'use strict';
// make-icon.js — generates the Leviathan brand icon.
//
// The icon is CODE, not a binary blob: the same geometry produces the SVG
// (crisp at any size, editable) and the PNG (what Discord and browsers want),
// so the two can never drift and anyone can regenerate them.
//
//   node bot/assets/make-icon.js
//
// DESIGN
//   * a dark rounded tile (the app-icon shape) with a vertical gradient and
//     a violet bloom — it has to hold its own on a dark Discord UI
//   * a leviathan coil: a logarithmic spiral whose body tapers from a thin
//     tail to a thick neck and then to a POINT. The point is the snout, and
//     it is what makes the shape read as a serpent rather than a spiral.
//   * the palette is the bot's own (bot/ui.js): violet 0x8b5cf6, cyan
//     0x22d3ee
//
// RENDERING
//   The coil is ONE polygon (the ribbon: outer edge + reversed inner edge),
//   rasterised with a scanline fill and 3x3 supersampling. Stamping it as a
//   chain of quads leaves seams — two overlapping quads each blend a
//   fractional edge over the background, and the union of two fractional
//   coverages is not the coverage of their union. One polygon has no
//   internal edges, so there is nothing to seam.
//
// The PNG encoder is a minimal RGBA writer (Node's zlib does the deflate).

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const S = 512;          // output size
const SS = 3;           // supersampling factor

// ---- palette (bot/ui.js) --------------------------------------------------
const VIOLET = [0x8b, 0x5c, 0xf6];
const CYAN = [0x22, 0xd3, 0xee];
const BG_TOP = [0x16, 0x12, 0x26];
const BG_BOT = [0x06, 0x06, 0x0c];
const BLOOM = [0x6d, 0x3b, 0xd6];

// ---- geometry -------------------------------------------------------------
const CX = S / 2;
const CY = S / 2;
const R0 = 0.072 * S;      // inner radius of the coil (the tail starts here)
const B = 0.225;           // spiral growth per radian
const TMAX = 2.45 * Math.PI; // how far the coil winds (1.23 turns)
const W_TAIL = 0.011 * S;  // tail thickness
const W_HEAD = 0.100 * S;  // neck thickness (the widest point)
const SNOUT = 0.17;        // the last fraction of the coil that tapers to a point
const TILE_R = 0.225 * S;  // rounded-square corner radius

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function spiralRadius(theta) {
  return R0 * Math.exp(B * theta);
}

// The body tapers from the tail (inner, thin) to the neck (outer, thick), and
// the last stretch comes to a POINT — that point is the snout.
function spiralWidth(theta) {
  const t = Math.min(1, Math.max(0, theta / TMAX));   // normalised 0..1
  if (t > 1 - SNOUT) {
    const u = (t - (1 - SNOUT)) / SNOUT;
    return W_HEAD * (1 - u * u) + 0.004 * S;
  }
  return W_TAIL + (W_HEAD - W_TAIL) * Math.pow(t / (1 - SNOUT), 1.7);
}

// where the body is widest — the eye sits there
function neckTheta() {
  return (1 - SNOUT) * TMAX;
}

// The coil sampled along its length. Each sample carries the body half-width
// and the radial normal (the body is offset radially, which is within ~12
// degrees of the true perpendicular for this growth rate).
function coilSamples(steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * TMAX;
    const r = spiralRadius(th);
    const w = spiralWidth(th) / 2;
    pts.push({
      th, r, w,
      x: CX + Math.cos(th) * r,
      y: CY + Math.sin(th) * r,
      nx: Math.cos(th),
      ny: Math.sin(th),
    });
  }
  return pts;
}

// The ribbon polygon: the outer edge forwards, the inner edge backwards.
function ribbonPolygon(pts) {
  const poly = [];
  for (const p of pts) poly.push(p.x + p.nx * p.w, p.y + p.ny * p.w);
  for (let i = pts.length - 1; i >= 0; i--) poly.push(pts[i].x - pts[i].nx * pts[i].w, pts[i].y - pts[i].ny * pts[i].w);
  return poly;
}

// ---- signed distance helper ---------------------------------------------
function sdRoundedRect(px, py, half, r) {
  const qx = Math.abs(px) - half + r;
  const qy = Math.abs(py) - half + r;
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.sqrt(ax * ax + ay * ay) + Math.min(Math.max(qx, qy), 0) - r;
}

// ---- rasteriser -----------------------------------------------------------
function rasterizePolygon(poly, cov, sz) {
  const edges = [];
  for (let i = 0; i < poly.length; i += 2) {
    const j = (i + 2) % poly.length;
    const x0 = poly[i];
    const y0 = poly[i + 1];
    const x1 = poly[j];
    const y1 = poly[j + 1];
    if (y0 !== y1) edges.push([x0, y0, x1, y1]);
  }
  const xs = [];
  for (let py = 0; py < sz; py++) {
    for (let sy = 0; sy < SS; sy++) {
      const y = py + (sy + 0.5) / SS;
      xs.length = 0;
      for (let e = 0; e < edges.length; e++) {
        const ed = edges[e];
        const y0 = ed[1];
        const y1 = ed[3];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          xs.push(ed[0] + ((y - y0) / (y1 - y0)) * (ed[2] - ed[0]));
        }
      }
      if (xs.length < 2) continue;
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        let a = xs[k];
        let b = xs[k + 1];
        if (b <= 0 || a >= sz) continue;
        if (a < 0) a = 0;
        if (b > sz) b = sz;
        const ia = Math.floor(a);
        const ib = Math.min(sz - 1, Math.floor(b - 1e-9));
        for (let px = ia; px <= ib; px++) {
          const l = Math.max(a, px);
          const r = Math.min(b, px + 1);
          const w = r - l;
          if (w > 0) cov[py * sz + px] += w / SS;
        }
      }
    }
  }
  for (let i = 0; i < cov.length; i++) if (cov[i] > 1) cov[i] = 1;
}

// The colour at a point: where the coil crosses the pixel's radius.
function coilColourAt(px, py) {
  const r = Math.hypot(px - CX, py - CY);
  if (r < 1e-6) return mix(CYAN, VIOLET, 0);
  const phi = Math.atan2(py - CY, px - CX);
  const th0 = Math.log(r / R0) / B;
  let best = null;
  for (let k = 0; k <= 2; k++) {
    const t = th0 + k * 2 * Math.PI;
    if (t < 0 || t > TMAX) continue;
    const diff = Math.abs(((t - phi) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
    if (!best || diff < best.diff) best = { t, diff };
  }
  const t = best ? Math.min(1, Math.max(0, best.t / TMAX)) : 0;
  return mix(CYAN, VIOLET, Math.pow(t, 0.85));
}

function renderRgba(size) {
  const sz = size || S;
  const k = sz / S;                      // the geometry is authored at S
  const cx = CX * k;
  const cy = CY * k;
  const buf = Buffer.alloc(sz * sz * 4);
  // background: vertical gradient + violet bloom, masked to the tile
  for (let py = 0; py < sz; py++) {
    for (let px = 0; px < sz; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = px + (sx + 0.5) / SS;
          const y = py + (sy + 0.5) / SS;
          const d = sdRoundedRect(x - cx, y - cy, sz / 2, TILE_R * k);
          const cov = Math.max(0, Math.min(1, 0.5 - d));
          if (cov <= 0) continue;
          const ty = y / sz;
          let col = mix(BG_TOP, BG_BOT, ty);
          const bd = Math.hypot(x - cx, y - cy * 0.92) / (0.78 * sz);
          const bloom = Math.max(0, 1 - bd);
          col = mix(col, BLOOM, 0.22 * bloom * bloom);
          r += col[0] * cov;
          g += col[1] * cov;
          b += col[2] * cov;
          a += cov;
        }
      }
      const o = (py * sz + px) * 4;
      const alpha = a / (SS * SS);
      const norm = alpha > 0 ? a : 1;
      buf[o] = Math.round(Math.max(0, Math.min(255, r / norm)));
      buf[o + 1] = Math.round(Math.max(0, Math.min(255, g / norm)));
      buf[o + 2] = Math.round(Math.max(0, Math.min(255, b / norm)));
      buf[o + 3] = Math.round(Math.max(0, Math.min(255, alpha * 255)));
    }
  }

  // the coil
  const pts = coilSamples(900).map((p) => ({
    th: p.th, nx: p.nx, ny: p.ny,
    x: p.x * k, y: p.y * k, w: p.w * k,
  }));
  const cov = new Float32Array(sz * sz);
  rasterizePolygon(ribbonPolygon(pts), cov, sz);
  for (let py = 0; py < sz; py++) {
    for (let px = 0; px < sz; px++) {
      const c = cov[py * sz + px];
      if (c <= 0) continue;
      const col = coilColourAt((px + 0.5) / k, (py + 0.5) / k);
      const o = (py * sz + px) * 4;
      const a = buf[o + 3] / 255;
      const na = c + a * (1 - c);
      buf[o] = Math.round((col[0] * c + buf[o] * a * (1 - c)) / na);
      buf[o + 1] = Math.round((col[1] * c + buf[o + 1] * a * (1 - c)) / na);
      buf[o + 2] = Math.round((col[2] * c + buf[o + 2] * a * (1 - c)) / na);
      buf[o + 3] = Math.round(na * 255);
    }
  }

  // the eye: a bright point where the neck is widest
  const nt = neckTheta();
  const nr = spiralRadius(nt);
  const ex = cx + Math.cos(nt) * nr * k;
  const ey = cy + Math.sin(nt) * nr * k;
  const eyeR = 0.024 * sz;
  for (let py = Math.max(0, Math.floor(ey - eyeR)); py <= Math.min(sz - 1, Math.ceil(ey + eyeR)); py++) {
    for (let px = Math.max(0, Math.floor(ex - eyeR)); px <= Math.min(sz - 1, Math.ceil(ex + eyeR)); px++) {
      let c = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = px + (sx + 0.5) / SS;
          const y = py + (sy + 0.5) / SS;
          if (Math.hypot(x - ex, y - ey) < eyeR) c++;
        }
      }
      c /= SS * SS;
      if (c <= 0) continue;
      const o = (py * sz + px) * 4;
      const a = buf[o + 3] / 255;
      const na = c + a * (1 - c);
      buf[o] = Math.round((0xa8 * c + buf[o] * a * (1 - c)) / na);
      buf[o + 1] = Math.round((0xf4 * c + buf[o + 1] * a * (1 - c)) / na);
      buf[o + 2] = Math.round((0xff * c + buf[o + 2] * a * (1 - c)) / na);
      buf[o + 3] = Math.round(na * 255);
    }
  }
  return buf;
}

// ---- PNG encoder ----------------------------------------------------------
let CRC_TABLE = null;
function crc32(buf) {
  if (!CRC_TABLE) {
    CRC_TABLE = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC_TABLE[n] = c;
    }
  }
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // colour type: RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- SVG ------------------------------------------------------------------
function buildSvg(size) {
  const k = size / S;
  const pts = coilSamples(320);
  const poly = ribbonPolygon(pts);
  const d = poly.map((v, i) => (i % 2 === 0 ? (i === 0 ? 'M' : 'L') : ' ') + (v * k).toFixed(2)).join('') + ' Z';
  const nt = neckTheta();
  const nr = spiralRadius(nt);
  const ex = (CX + Math.cos(nt) * nr) * k;
  const ey = (CY + Math.sin(nt) * nr) * k;
  const rr = (TILE_R * k).toFixed(2);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#161226"/>
      <stop offset="1" stop-color="#06060c"/>
    </linearGradient>
    <radialGradient id="bloom" cx="0.5" cy="0.42" r="0.62">
      <stop offset="0" stop-color="#6d3bd6" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#6d3bd6" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coil" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#22d3ee"/>
      <stop offset="0.55" stop-color="#5aa8f8"/>
      <stop offset="1" stop-color="#8b5cf6"/>
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${rr}" fill="url(#bg)"/>
  <rect width="${size}" height="${size}" rx="${rr}" fill="url(#bloom)"/>
  <path d="${d}" fill="url(#coil)"/>
  <circle cx="${ex.toFixed(2)}" cy="${ey.toFixed(2)}" r="${(0.024 * S * k).toFixed(2)}" fill="#a8f4ff"/>
</svg>
`;
}

// ---- write ----------------------------------------------------------------
const here = __dirname;
const targets = [
  { dir: here, base: 'leviathan-icon' },
  { dir: path.join(here, '..', '..', 'web', 'public'), base: 'leviathan-icon' },
];

const png = encodePng(S, S, renderRgba());
const svg = buildSvg(S);

// the small sizes: Discord shows the avatar at 32-128 px, so the icon has to
// survive being scaled down. The rasteriser is resolution independent.
const png128 = encodePng(128, 128, renderRgba(128));
const png64 = encodePng(64, 64, renderRgba(64));

for (const t of targets) {
  fs.mkdirSync(t.dir, { recursive: true });
  fs.writeFileSync(path.join(t.dir, t.base + '.png'), png);
  fs.writeFileSync(path.join(t.dir, t.base + '-128.png'), png128);
  fs.writeFileSync(path.join(t.dir, t.base + '-64.png'), png64);
  fs.writeFileSync(path.join(t.dir, t.base + '.svg'), svg);
  fs.writeFileSync(path.join(t.dir, t.base + '-64.svg'), buildSvg(64));
  console.log('wrote', path.join(t.dir, t.base + '.png'), '(' + png.length + ' bytes)');
}
console.log('done. png ' + S + 'x' + S + ' (+128, +64), svg scalable.');

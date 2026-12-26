// Project-specific icon for FX Pocket Cheat: minimal pocket rate card with two-way arrows.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function roundRectSDF(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function blend(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(bg[0] * (1 - a) + fg[0] * a),
    Math.round(bg[1] * (1 - a) + fg[1] * a),
    Math.round(bg[2] * (1 - a) + fg[2] * a)
  ];
}

const FOREST = [0x34, 0x57, 0x47];
const PAPER = [0xf5, 0xf3, 0xec];
const CARD = [0xff, 0xfe, 0xf9];
const INK = [0x2c, 0x38, 0x2f];
const CLAY = [0xb8, 0x62, 0x44];
const MUTED = [0xc9, 0xce, 0xc3];

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const aa = Math.max(1, n / 220);
  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    data[row] = 0;
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      let col = FOREST;

      // Subtle paper pocket card centered
      const cardD = roundRectSDF(u, v, 0.5, 0.5, 0.34, 0.25, 0.065);
      if (cardD < aa / n) {
        col = blend(col, CARD, 0.5 - cardD * n / aa);
      }
      // Subtle top accent band on the card
      if (cardD < 0) {
        const bandD = Math.max(cardD, v - 0.335);
        if (bandD < aa / n) {
          col = blend(col, PAPER, 0.5 - bandD * n / aa);
        }
        // Subtle divider lines representing a rate table
        const line1 = Math.abs(v - 0.335);
        if (u > 0.16 && u < 0.84 && line1 < 0.009) {
          col = blend(col, MUTED, 1 - line1 / 0.009);
        }
        const dot1 = Math.hypot(u - 0.26, v - 0.292) - 0.017;
        if (dot1 < aa / n) col = blend(col, CLAY, 0.5 - dot1 * n / aa);
        const dot2 = Math.hypot(u - 0.33, v - 0.292) - 0.017;
        if (dot2 < aa / n) col = blend(col, FOREST, 0.5 - dot2 * n / aa);
      }

      // Clean two-way exchange arrows (upper points right, lower points left)
      const stroke = 0.025;
      const d1 = distToSegment(u, v, 0.29, 0.455, 0.71, 0.455);
      const d2 = distToSegment(u, v, 0.61, 0.388, 0.71, 0.455);
      const d3 = distToSegment(u, v, 0.61, 0.522, 0.71, 0.455);
      const upper = Math.min(d1, d2, d3) - stroke;
      if (upper < aa / n) col = blend(col, FOREST, 0.5 - upper * n / aa);

      const d4 = distToSegment(u, v, 0.29, 0.605, 0.71, 0.605);
      const d5 = distToSegment(u, v, 0.29, 0.605, 0.39, 0.538);
      const d6 = distToSegment(u, v, 0.29, 0.605, 0.39, 0.672);
      const lower = Math.min(d4, d5, d6) - stroke;
      if (lower < aa / n) col = blend(col, INK, 0.5 - lower * n / aa);

      const off = row + 1 + x * 3;
      data[off] = col[0];
      data[off + 1] = col[1];
      data[off + 2] = col[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');

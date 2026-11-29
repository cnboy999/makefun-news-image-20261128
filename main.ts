// The World in One Day — Saturday 28 November 2026.
//
// A one-page newspaper front page drawn entirely in code: a masthead naming
// the day, six lead stories with drawn pictures, a schematic world map with
// numbered story locations, and a 26-story index — 32 stories in all, each
// with its source. Every pixel is painted here with the program's own 5x7
// pixel font and written out as a PNG with a hand-rolled encoder (Node's
// zlib for the image data, a small CRC table for the chunks). Nothing is
// loaded from disk and nothing is fetched, so two runs always write the
// same bytes.
//
// Run it with: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------------------
// A 5x7 pixel font, drawn from scratch. One row per string, "1" is a lit
// pixel. Capitals, digits and the punctuation the headlines need only.
// ---------------------------------------------------------------------------

const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
};

// ---------------------------------------------------------------------------
// A small canvas: an RGB buffer with filled rectangles, discs, straight
// lines and text on top. Everything is clipped to the canvas.
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

class Canvas {
  readonly w: number;
  readonly h: number;
  private px: Buffer;

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.px = Buffer.alloc(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }

  set(x: number, y: number, c: RGB): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }

  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w));
    const y1 = Math.min(this.h, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.set(xx, yy, c);
    }
  }

  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let yy = -r; yy <= r; yy++) {
      for (let xx = -r; xx <= r; xx++) {
        if (xx * xx + yy * yy <= r * r) this.set(cx + xx, cy + yy, c);
      }
    }
  }

  // Outline of an ellipse (used for the atom's orbits): sample points.
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, thick = 1): void {
    for (let a = 0; a < 360; a += 2) {
      const rad = (a * Math.PI) / 180;
      const x = Math.round(cx + rx * Math.cos(rad));
      const y = Math.round(cy + ry * Math.sin(rad));
      for (let dy = 0; dy < thick; dy++) {
        for (let dx = 0; dx < thick; dx++) this.set(x + dx, y + dy, c);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB, thick = 1): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(x0 + ((x1 - x0) * s) / steps);
      const y = Math.round(y0 + ((y1 - y0) * s) / steps);
      for (let dy = 0; dy < thick; dy++) {
        for (let dx = 0; dx < thick; dx++) this.set(x + dx, y + dy, c);
      }
    }
  }

  // A polyline through a list of points.
  polyline(points: Array<[number, number]>, c: RGB, thick = 1): void {
    for (let i = 0; i + 1 < points.length; i++) {
      this.line(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], c, thick);
    }
  }

  // Width of a string at a scale: 6 columns per glyph, one blank column
  // between letters, no trailing blank.
  textWidth(text: string, scale: number): number {
    if (!text) return 0;
    return text.length * 6 * scale - scale;
  }

  text(x: number, y: number, text: string, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of text) {
      const glyph = FONT[ch] ?? FONT[" "];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row][col] === "1") {
            this.fillRect(cx + col * scale, y + row * scale, scale, scale, c);
          }
        }
      }
      cx += 6 * scale;
    }
  }

  centered(x: number, y: number, w: number, text: string, scale: number, c: RGB): void {
    const tw = this.textWidth(text, scale);
    this.text(x + Math.max(0, Math.round((w - tw) / 2)), y, text, scale, c);
  }

  // Greedy word wrap: lines that fit inside maxWidth at the given scale.
  wrap(text: string, maxWidth: number, scale: number): string[] {
    const words = text.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const word of words) {
      const trial = cur ? cur + " " + word : word;
      if (this.textWidth(trial, scale) <= maxWidth || !cur) {
        cur = trial;
      } else {
        lines.push(cur);
        cur = word;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  bytes(): Buffer {
    return this.px;
  }
}

// ---------------------------------------------------------------------------
// PNG writing, by hand: signature, IHDR, one IDAT with the deflated
// scanlines (filter byte 0 on every row), IEND. CRC32 over type+data.
// ---------------------------------------------------------------------------

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePng(c: Canvas): Buffer {
  const raw = Buffer.alloc((c.w * 3 + 1) * c.h);
  const px = c.bytes();
  for (let y = 0; y < c.h; y++) {
    raw[y * (c.w * 3 + 1)] = 0;
    px.copy(raw, y * (c.w * 3 + 1) + 1, y * c.w * 3, (y + 1) * c.w * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(c.w, 0);
  ihdr.writeUInt32BE(c.h, 4);
  ihdr[8] = 8; // 8 bits per channel
  ihdr[9] = 2; // truecolour RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Palette, stories and the small drawn pictures.
// ---------------------------------------------------------------------------

const PAPER: RGB = [246, 241, 227];
const INK: RGB = [26, 26, 26];
const NAVY: RGB = [22, 40, 63];
const RED: RGB = [176, 42, 42];
const GREEN: RGB = [30, 92, 58];
const GOLD: RGB = [201, 162, 39];
const WHITE: RGB = [255, 255, 255];
const CARD: RGB = [255, 255, 255];
const MUTED: RGB = [90, 90, 84];
const SKY: RGB = [214, 228, 240];
const SAND: RGB = [232, 214, 178];
const LAND: RGB = [168, 188, 138];
const SEA: RGB = [186, 214, 232];

interface Lead {
  num: string;
  kicker: string;
  headline: string;
  summary: string;
  accent: RGB;
}

type IconFn = (cv: Canvas, x: number, y: number, s: number) => void;

// A seismograph trace over cracked ground: the Los Angeles quake.
function drawQuake(cv: Canvas, x: number, y: number, s: number): void {
  cv.fillRect(x, y, s, s, SKY);
  // Seismograph paper.
  cv.fillRect(x + 8, y + 10, s - 16, 52, WHITE);
  cv.polyline(
    [
      [x + 12, y + 36],
      [x + 26, y + 36],
      [x + 32, y + 22],
      [x + 38, y + 50],
      [x + 44, y + 30],
      [x + 50, y + 44],
      [x + 58, y + 18],
      [x + 64, y + 54],
      [x + 70, y + 36],
      [x + 84, y + 36],
      [x + 90, y + 26],
      [x + 96, y + 46],
      [x + 102, y + 36],
      [x + s - 12, y + 36],
    ],
    RED,
    2,
  );
  // Ground and a cracked house.
  cv.fillRect(x, y + s - 40, s, 40, SAND);
  cv.fillRect(x + 18, y + s - 62, 34, 24, WHITE);
  cv.polyline(
    [
      [x + 14, y + s - 60],
      [x + 35, y + s - 74],
      [x + 56, y + s - 60],
    ],
    INK,
    3,
  );
  cv.line(x + 35, y + s - 62, x + 30, y + s - 40, INK, 2);
  cv.line(x + 30, y + s - 40, x + 38, y + s - 28, INK, 2);
  cv.line(x + 38, y + s - 28, x + 32, y + s - 14, INK, 2);
  cv.line(x + 70, y + s - 40, x + 78, y + s - 24, INK, 2);
  cv.line(x + 78, y + s - 24, x + 72, y + s - 8, INK, 2);
  cv.text(x + 66, y + s - 34, "M5.0", 2, RED);
}

// A ballot box with one vote going in: the Victorian election.
function drawBallot(cv: Canvas, x: number, y: number, s: number): void {
  cv.fillRect(x, y, s, s, SKY);
  cv.fillRect(x + s / 2 - 30, y + 40, 60, 52, NAVY);
  cv.fillRect(x + s / 2 - 30, y + 40, 60, 10, RED);
  cv.fillRect(x + s / 2 - 11, y + 34, 22, 8, INK);
  cv.line(x + s / 2 - 16, y + 64, x + s / 2 - 5, y + 78, WHITE, 4);
  cv.line(x + s / 2 - 5, y + 78, x + s / 2 + 16, y + 52, WHITE, 4);
  cv.fillRect(x + 14, y + s - 16, s - 28, 4, INK);
  cv.text(x + s / 2 - 18, y + 12, "VOTE", 2, NAVY);
}

// A goal, a ball and a 4-0 scoreboard: Brentford's rout.
function drawFootball(cv: Canvas, x: number, y: number, s: number): void {
  cv.fillRect(x, y, s, s, GREEN);
  // Goal frame.
  cv.fillRect(x + 6, y + 8, 4, 26, WHITE);
  cv.fillRect(x + 6, y + 8, 34, 4, WHITE);
  cv.fillRect(x + 36, y + 8, 4, 26, WHITE);
  // Ball (above the scoreboard, so it stays visible at the small size).
  cv.disc(x + 24, y + 30, 6, WHITE);
  cv.disc(x + 24, y + 30, 2, INK);
  // Scoreboard.
  cv.fillRect(x + 4, y + s - 20, s - 8, 16, INK);
  cv.text(x + 8, y + s - 17, "4-0", 2, GOLD);
}

// An atom: the Taiwan nuclear referendum.
function drawAtom(cv: Canvas, x: number, y: number, s: number): void {
  cv.fillRect(x, y, s, s, SKY);
  const cx = x + s / 2;
  const cy = y + s / 2;
  cv.ellipse(cx, cy, 22, 9, NAVY, 2);
  cv.ellipse(cx, cy, 9, 22, NAVY, 2);
  cv.disc(cx, cy, 5, RED);
  cv.disc(cx + 18, cy - 6, 3, GOLD);
  cv.disc(cx - 6, cy + 18, 3, GOLD);
}

// A parliament building: the Netanyahu-Eisenkot deal.
function drawParliament(cv: Canvas, x: number, y: number, s: number): void {
  cv.fillRect(x, y, s, s, SKY);
  const bx = x + 8;
  const by = y + 20;
  cv.fillRect(bx, by, s - 16, 8, NAVY);
  cv.fillRect(bx + 4, by + 8, 6, 22, NAVY);
  cv.fillRect(bx + 16, by + 8, 6, 22, NAVY);
  cv.fillRect(bx + 28, by + 8, 6, 22, NAVY);
  cv.fillRect(bx + 40, by + 8, 6, 22, NAVY);
  cv.fillRect(bx, by + 30, s - 16, 6, NAVY);
  // Dome.
  cv.disc(bx + (s - 16) / 2, by + 2, 10, RED);
  cv.fillRect(bx + (s - 16) / 2 - 10, by - 2, 20, 6, RED);
}

// Rising bars with a price tag: Black Friday's record spend.
function drawChart(cv: Canvas, x: number, y: number, s: number): void {
  cv.fillRect(x, y, s, s, GREEN);
  const base = y + s - 12;
  const bars: Array<[number, number]> = [
    [10, 12],
    [22, 18],
    [34, 26],
    [46, 34],
  ];
  for (const [bx, bh] of bars) {
    cv.fillRect(x + bx, base - bh, 8, bh, GOLD);
  }
  cv.line(x + 6, base, x + s - 6, base, WHITE, 2);
}

// ---------------------------------------------------------------------------
// The schematic world map: rough landmasses, red numbered dots for the six
// lead stories, small plain dots for other stories' places.
// ---------------------------------------------------------------------------

function drawMap(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, SEA);
  // North America.
  cv.fillRect(x + 28, y + 12, 150, 34, LAND);
  cv.fillRect(x + 52, y + 46, 120, 18, LAND);
  cv.disc(x + 60, y + 30, 18, LAND);
  // South America.
  cv.fillRect(x + 165, y + 62, 52, 22, LAND);
  cv.disc(x + 190, y + 78, 14, LAND);
  // Europe.
  cv.fillRect(x + 440, y + 8, 64, 22, LAND);
  cv.disc(x + 452, y + 18, 12, LAND);
  // Africa.
  cv.fillRect(x + 460, y + 34, 74, 34, LAND);
  cv.disc(x + 500, y + 68, 16, LAND);
  // Asia.
  cv.fillRect(x + 530, y + 8, 240, 30, LAND);
  cv.fillRect(x + 580, y + 38, 150, 20, LAND);
  cv.disc(x + 760, y + 26, 22, LAND);
  // Australia.
  cv.fillRect(x + 800, y + 66, 76, 18, LAND);
  cv.disc(x + 838, y + 74, 12, LAND);

  const numbered: Array<[number, number, string]> = [
    [96, 44, "1"], // California
    [852, 74, "2"], // Victoria
    [452, 16, "3"], // London
    [724, 42, "4"], // Taiwan
    [552, 28, "5"], // Israel
    [160, 34, "6"], // United States
  ];
  for (const [dx, dy, n] of numbered) {
    cv.disc(x + dx, y + dy, 10, RED);
    cv.text(x + dx - 3, y + dy - 7, n, 2, WHITE);
  }
  const plain: Array<[number, number]> = [
    [590, 44], // Kuwait
    [186, 70], // Peru
    [640, 48], // India
    [498, 22], // Ukraine
    [920, 84], // New Zealand
    [680, 48], // China
    [140, 56], // Mexico
    [596, 30], // Turkiye
  ];
  for (const [dx, dy] of plain) {
    cv.disc(x + dx, y + dy, 4, NAVY);
  }
}

// ---------------------------------------------------------------------------
// Layout: masthead, two lead rows, the map, the 28-story index, footer.
// ---------------------------------------------------------------------------

const W = 1024;
const H = 1024;
const MX = 20;
const CW = W - 2 * MX; // 984

function drawCard(cv: Canvas, x: number, y: number, w: number, h: number, accent: RGB): void {
  cv.fillRect(x, y, w, h, CARD);
  cv.fillRect(x, y, w, 6, accent);
  cv.fillRect(x, y, 1, h, MUTED);
  cv.fillRect(x + w - 1, y, 1, h, MUTED);
  cv.fillRect(x, y + h - 1, w, 1, MUTED);
}

// Big lead panel: icon left, kicker + headline + summary right.
function drawLead(
  cv: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  story: Lead,
  icon: IconFn,
): void {
  drawCard(cv, x, y, w, h, story.accent);
  const isz = 120;
  icon(cv, x + 16, y + 24, isz);
  const tx = x + 16 + isz + 16;
  const tw = w - (16 + isz + 16) - 16;
  cv.text(tx, y + 16, story.kicker, 2, RED);
  const head = cv.wrap(story.headline, tw, 3);
  let hy = y + 40;
  for (const line of head.slice(0, 2)) {
    cv.text(tx, hy, line, 3, INK);
    hy += 26;
  }
  const sum = cv.wrap(story.summary, tw, 2);
  let sy = hy + 8;
  for (const line of sum.slice(0, 3)) {
    cv.text(tx, sy, line, 2, MUTED);
    sy += 18;
  }
}

// Small lead panel: kicker on top, icon left, headline right, sub-line below.
function drawSmallLead(
  cv: Canvas,
  x: number,
  y: number,
  w: number,
  h: number,
  story: Lead,
  icon: IconFn,
): void {
  drawCard(cv, x, y, w, h, story.accent);
  cv.text(x + 10, y + 12, story.kicker, 2, RED);
  const isz = 56;
  icon(cv, x + 10, y + 32, isz);
  const tx = x + 10 + isz + 8;
  const tw = w - (10 + isz + 8) - 10;
  const head = cv.wrap(story.headline, tw, 2);
  let hy = y + 34;
  for (const line of head.slice(0, 3)) {
    cv.text(tx, hy, line, 2, INK);
    hy += 15;
  }
  const sub = cv.wrap(story.summary, w - 20, 2);
  let sy = y + 96;
  for (const line of sub.slice(0, 2)) {
    cv.text(x + 10, sy, line, 2, MUTED);
    sy += 15;
  }
}

interface IndexItem {
  head: string;
  sub: string;
}

function build(): Canvas {
  const cv = new Canvas(W, H, PAPER);

  // Masthead.
  cv.fillRect(0, 0, W, 112, NAVY);
  cv.centered(0, 12, W, "T H E   W O R L D   I N   O N E   D A Y", 2, GOLD);
  cv.centered(0, 38, W, "SATURDAY 28 NOVEMBER 2026", 5, WHITE);
  cv.fillRect(MX, 90, CW, 3, RED);
  cv.centered(0, 96, W, "32 STORIES, ONE DAY - CHECKED AGAINST REPORTS OF 28 NOV 2026", 2, WHITE);

  // Lead row A: two big panels.
  const leadsA: Array<{ story: Lead; icon: IconFn }> = [
    {
      story: {
        num: "1",
        kicker: "1 - CALIFORNIA - LEAD",
        headline: "M5.0 QUAKE SHAKES LOS ANGELES",
        summary: "BIGGEST NEAR LA SINCE 2014. 40+ AFTERSHOCKS FOLLOW.",
        accent: RED,
      },
      icon: drawQuake,
    },
    {
      story: {
        num: "2",
        kicker: "2 - VICTORIA, AUSTRALIA",
        headline: "COALITION ENDS 12 YEARS OF LABOR",
        summary: "JESS WILSON, 36, FIRST WOMAN PREMIER. CARROLL LOSES HIS SEAT.",
        accent: NAVY,
      },
      icon: drawBallot,
    },
  ];
  const aw = (CW - 16) / 2;
  for (let i = 0; i < 2; i++) {
    drawLead(cv, MX + i * (aw + 16), 122, aw, 164, leadsA[i].story, leadsA[i].icon);
  }

  // Lead row B: four small panels.
  const leadsB: Array<{ story: Lead; icon: IconFn }> = [
    {
      story: {
        num: "3",
        kicker: "3 - FOOTBALL",
        headline: "BRENTFORD 4-0 MAN UTD",
        summary: "POCHETTINO HOME DEBUT (REUTERS)",
        accent: GREEN,
      },
      icon: drawFootball,
    },
    {
      story: {
        num: "4",
        kicker: "4 - TAIWAN",
        headline: "TAIWAN BACKS NUCLEAR REVIVAL",
        summary: "CHINA FLIES WARPLANES (HINDU)",
        accent: GOLD,
      },
      icon: drawAtom,
    },
    {
      story: {
        num: "5",
        kicker: "5 - ISRAEL",
        headline: "NETANYAHU OFFERS PM ROTATION",
        summary: "EISENKOT TO LEAD FIRST (REUTERS)",
        accent: NAVY,
      },
      icon: drawParliament,
    },
    {
      story: {
        num: "6",
        kicker: "6 - SHOPPING",
        headline: "BLACK FRIDAY ONLINE",
        summary: "SPEND $13.1BN, UP 11% (REUTERS)",
        accent: RED,
      },
      icon: drawChart,
    },
  ];
  const bw = (CW - 3 * 12) / 4;
  for (let i = 0; i < 4; i++) {
    drawSmallLead(cv, MX + i * (bw + 12), 296, bw, 128, leadsB[i].story, leadsB[i].icon);
  }

  // World map band.
  cv.text(MX, 432, "WHERE IT HAPPENED - RED NUMBERS ARE LEADS 1-6, DOTS ARE THE REST", 2, RED);
  drawMap(cv, MX, 448, CW, 88);

  // Index header.
  cv.text(MX, 544, "THE REST OF THE DAY", 2, RED);
  cv.fillRect(MX, 562, CW, 2, INK);

  // Index: 26 stories, two columns of 13, two lines each, 2px of air
  // between every line so the small text stays readable.
  const index: IndexItem[] = [
    { head: "ZELENSKYY DENOUNCES TRUMP", sub: "CALLING PUTIN A FRIEND (THE HINDU)" },
    { head: "KUWAIT SUMMONS IRAN ENVOY", sub: "DRONE ATTACK KILLS 2 ITALIANS (NDTV)" },
    { head: "US DISABLES SHIP IN BID", sub: "TO BREACH IRAN PORT BLOCKADE (NDTV)" },
    { head: "KUNAR SCHOOL BLAST", sub: "KILLS 7, WOUNDS 97 (THE HINDU)" },
    { head: "WORLD LIBERTY TOKEN", sub: "FALLS ABOUT 50% OVERNIGHT (REUTERS)" },
    { head: "EL NINO FLOODS HIT", sub: "PERU AND ECUADOR (AL JAZEERA)" },
    { head: "INDIA: 850-SEAT LOK SABHA PLAN", sub: "CALLED ESCAPE PLAN BY GANDHI (THE HINDU)" },
    { head: "TURKIYE, PAKISTAN, SAUDI", sub: "HOLD 2ND MECCA PACT MEETING (ANADOLU)" },
    { head: "400,000+ IN US WITHOUT POWER", sub: "AFTER THANKSGIVING STORM (ANADOLU)" },
    { head: "UEFA PROBES VIOLENCE", sub: "BESIKTAS-HAPOEL, MARSEILLE (ANADOLU)" },
    { head: "UN RAPPORTEUR ALBANESE", sub: "IN MEXICO AFTER COSTA RICA BAR (REUTERS)" },
    { head: "PUTIN UNVEILS NEW", sub: "NUCLEAR SUBMARINE (NDTV)" },
    { head: "RUSSIA EXTENDS JET FUEL", sub: "EXPORT BAN TO MARCH 2027 (ANADOLU)" },
    { head: "CHINA BUDGET DOWN JACKETS", sub: "UNDER 500 YUAN SELL BRISKLY (REUTERS)" },
    { head: "ALAVES BEAT REAL MADRID 2-1", sub: "END 10-MATCH WINNING RUN (REUTERS)" },
    { head: "SIMA SCORES 5 IN 38 MINUTES", sub: "LENS 5-2 ANGERS (REUTERS)" },
    { head: "DAVIS CUP: SPAIN BEAT BRITAIN 2-0", sub: "ALCARAZ LEADS SPAIN INTO FINAL (NDTV)" },
    { head: "AL-NASSR FIRST TO SCORE IN", sub: "100 STRAIGHT LEAGUE GAMES (OPTA)" },
    { head: "CHESS: GUKESH VS SINDAROV", sub: "DRAW IN GAME 4 (NDTV)" },
    { head: "CANARY ISLANDS BOAT", sub: "DEATH TOLL RISES TO 14 (AL JAZEERA)" },
    { head: "REPORT: IRAN USED STARLINK", sub: "IN STRIKES ON US FORCES (WASH POST)" },
    { head: "REPUBLICANS OPEN TO", sub: "RETHINKING TRUMP TARIFFS (AP)" },
    { head: "FOREST 3-2 CHELSEA", sub: "FIRST HOME WIN IN 29 YEARS (ALLSPORTS)" },
    { head: "INTER MIAMI OUT OF PLAYOFFS", sub: "1-0 TO COLUMBUS CREW (ALLSPORTS)" },
    { head: "SAP PLANS TO CUT", sub: "AT LEAST 10,000 JOBS (BLOOMBERG)" },
    { head: "NVIDIA BLACKWELL CHIPS", sub: "IN SHANGHAI DATA CENTER (BLOOMBERG)" },
  ];
  const colW = (CW - 16) / 2;
  const rowH = 32;
  for (let i = 0; i < index.length; i++) {
    const col = Math.floor(i / 13);
    const row = i % 13;
    const ix = MX + col * (colW + 16);
    const iy = 570 + row * rowH;
    cv.text(ix, iy, index[i].head, 2, INK);
    cv.text(ix, iy + 16, index[i].sub, 2, MUTED);
  }

  // Footer.
  cv.fillRect(MX, 994, CW, 2, INK);
  cv.centered(0, 1002, W, "32 STORIES FROM REPORTS OF SATURDAY 28 NOVEMBER 2026", 2, MUTED);

  return cv;
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePng(build()));

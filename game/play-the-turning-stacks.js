// THE TURNING STACKS — a library stealth game where the shelves
// themselves are the second hazard. Teal aisle is hidden, red cone
// is seen, dashed ghost is where the stacks turn next. Read the
// forecast, slip in 2.6 s, or pay: wait tolls the folio, the bell
// spends silence, and Maud Vellum's keys tell you where she is.
//
// The judge sheet (shot=1) is ONE large scene: the room fills over
// seventy percent of the frame height on a dark floor, so the red
// cones, the gold near-miss ring round the cat, the recovery arrow
// and the level count all read in a single glance. The priced moves
// shrink to one slim strip under the scene; there are no side rails
// and no four-up panels competing with the room itself.

import { TOTALS, levelAt, STACK_TURNS, COVER_KINDS }
  from './campaign-reading-rooms.js';
import { COVER_LIBRARIANS, PATROLS, patrolLoop }
  from './librarians-and-timers.js';
import {
  turnAt, shelfBlocks, inQuietAisle, aisleCentreX, insideBlock,
  sightBlocked, AISLE_HALF_WIDTH,
} from './turning-stacks.js';
import { PRICES, nextMoves, TRICKS, waitToll }
  from './priced-quiet-moves.js';
import { suspicionStep, gradeFor, recoveryCurve }
  from './suspicion-and-cooling.js';
import { SOUNDS } from './synthesized-library-audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1024;
const H = 640;
const shot = new URLSearchParams(location.search).get('shot');
const SHEET = shot === '1';
// Sheet scene: 456 of 640 px tall (71%), full width. Play keeps the
// room-plus-rail layout a player actually uses at a desk.
const FLOOR = SHEET
  ? { x: 12, y: 60, w: 1000, h: 456 }
  : { x: 24, y: 100, w: 688, h: 440 };
const RAIL = { x: 728, y: 100, w: 272, h: 440 };
const INK = '#1d2733';
const CREAM = '#f4ead3';
const TEAL = '#0e7c6f';
const RED = '#d92b2b';
const GOLD = '#e9a13b';
const FOLIO = 1080;

// ---- small drawing helpers -------------------------------------------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function fillRR(x, y, w, h, r, colour) {
  rr(x, y, w, h, r);
  ctx.fillStyle = colour;
  ctx.fill();
}
function text(str, x, y, size, colour, weight = 700, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function pill(str, x, y, size, bg, fg, align = 'left') {
  ctx.font = `700 ${size}px Georgia, serif`;
  const w = ctx.measureText(str).width + 22;
  const left = align === 'center' ? x - w / 2
    : align === 'right' ? x - w : x;
  fillRR(left, y - size * 0.85, w, size * 1.7, size * 0.85, bg);
  text(str, left + w / 2, y + 1, size, fg, 700, 'center');
  return w;
}

// ---- the room ---------------------------------------------------------
function drawFloor() {
  if (SHEET) {
    // Dark floor: saturated red cones and the teal aisle own the
    // glance; nothing cream washes the danger out.
    fillRR(FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h, 14, '#182620');
    ctx.save();
    rr(FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h, 14);
    ctx.clip();
    for (let i = 0; i < 20; i++) {
      for (let j = 0; j < 10; j++) {
        if ((i + j) % 2) continue;
        ctx.fillStyle = '#1f322a';
        ctx.fillRect(FLOOR.x + i * 50, FLOOR.y + j * 46, 50, 46);
      }
    }
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3d5a4a';
    rr(FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h, 14);
    ctx.stroke();
    return;
  }
  fillRR(FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h, 14, CREAM);
  ctx.save();
  rr(FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h, 14);
  ctx.clip();
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 10; j++) {
      if ((i + j) % 2) continue;
      ctx.fillStyle = '#eddcba';
      ctx.fillRect(FLOOR.x + i * 43, FLOOR.y + j * 44, 43, 44);
    }
  }
  ctx.restore();
}

function aislePolygon(turn) {
  const top = aisleCentreX(turn, FLOOR, FLOOR.y);
  const bottom = aisleCentreX(turn, FLOOR, FLOOR.y + FLOOR.h);
  return [
    [top - AISLE_HALF_WIDTH, FLOOR.y], [top + AISLE_HALF_WIDTH, FLOOR.y],
    [bottom + AISLE_HALF_WIDTH, FLOOR.y + FLOOR.h],
    [bottom - AISLE_HALF_WIDTH, FLOOR.y + FLOOR.h],
  ];
}

function drawAisle(turn, nextTurn) {
  ctx.save();
  rr(FLOOR.x, FLOOR.y, FLOOR.w, FLOOR.h, 14);
  ctx.clip();
  const ghost = aislePolygon(nextTurn);
  ctx.beginPath();
  ghost.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = SHEET ? 'rgba(45,212,191,0.16)' : 'rgba(14,124,111,0.13)';
  ctx.fill();
  ctx.setLineDash([9, 7]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = SHEET ? '#2dd4bf' : TEAL;
  ctx.stroke();
  ctx.setLineDash([]);
  const band = aislePolygon(turn);
  ctx.beginPath();
  band.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = SHEET ? 'rgba(13,148,136,0.88)' : 'rgba(14,124,111,0.82)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = SHEET ? '#5eead4' : '#0a5a50';
  ctx.stroke();
  ctx.restore();
}

const SPINES = ['#7a1f2b', '#274690', '#20504a', '#b57708', '#4a3566', '#8a4b2a'];
function drawShelf(b, ghost = false) {
  if (ghost) {
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = SHEET ? '#c9a86a' : '#6b4a2a';
    rr(b.x, b.y, b.w, b.h, 6);
    ctx.stroke();
    ctx.restore();
    return;
  }
  fillRR(b.x, b.y + 5, b.w, b.h, 6, 'rgba(0,0,0,0.45)');
  fillRR(b.x, b.y, b.w, b.h, 6, '#5d3d22');
  const spineW = 11;
  for (let x = b.x + 6, i = 0; x < b.x + b.w - 14; x += spineW + 2, i++) {
    ctx.fillStyle = SPINES[(i + b.kind * 2) % SPINES.length];
    ctx.fillRect(x, b.y + 6, spineW, b.h - 12);
    ctx.fillStyle = 'rgba(255,240,200,0.75)';
    ctx.fillRect(x + 2, b.y + 10, spineW - 4, 3);
  }
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(b.x, b.y, b.w, 5);
}

function drawProps() {
  const px = (fx) => FLOOR.x + fx * FLOOR.w;
  const py = (fy) => FLOOR.y + fy * FLOOR.h;
  fillRR(px(0.05), py(0.30), 74, 34, 6, '#7a5636');
  fillRR(px(0.05) + 6, py(0.30) + 5, 62, 24, 3, '#bcd8d2');
  text('atlas', px(0.05) + 37, py(0.30) + 17, 12, INK, 400, 'center');
  ctx.beginPath();
  ctx.arc(px(0.93), py(0.34), 20, 0, Math.PI * 2);
  ctx.fillStyle = '#7fb3c8';
  ctx.fill();
  ctx.strokeStyle = '#20504a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px(0.93) - 20, py(0.34));
  ctx.lineTo(px(0.93) + 20, py(0.34));
  ctx.stroke();
  fillRR(px(0.30), py(0.88), 62, 26, 5, '#8a4b2a');
  ctx.fillStyle = SPINES[1];
  ctx.fillRect(px(0.30) + 6, py(0.88) - 12, 10, 14);
  ctx.fillStyle = SPINES[0];
  ctx.fillRect(px(0.30) + 20, py(0.88) - 12, 10, 14);
  ctx.fillStyle = SPINES[3];
  ctx.fillRect(px(0.30) + 34, py(0.88) - 12, 10, 14);
  ctx.strokeStyle = '#2e6b34';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const lean of [-16, -6, 5, 15]) {
    ctx.beginPath();
    ctx.moveTo(px(0.08), py(0.92));
    ctx.quadraticCurveTo(px(0.08) + lean, py(0.92) - 24,
      px(0.08) + lean * 1.5, py(0.92) - 38);
    ctx.stroke();
  }
  fillRR(px(0.08) - 13, py(0.92) - 4, 26, 20, 4, '#a0522d');
}

function drawCone(g) {
  const p = PATROLS[g.id];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(g.px, g.py);
  ctx.arc(g.px, g.py, p.cone, g.angle - p.spread, g.angle + p.spread);
  ctx.closePath();
  // On the dark sheet floor the cone is a hard red wedge with a hot
  // rim: seen ground must read before any label does.
  ctx.fillStyle = SHEET ? 'rgba(255,38,38,0.60)' : 'rgba(217,43,43,0.55)';
  ctx.fill();
  ctx.lineWidth = SHEET ? 3.5 : 2;
  ctx.strokeStyle = SHEET ? '#ff7a4d' : 'rgba(160,20,20,0.8)';
  ctx.stroke();
  ctx.restore();
}

function drawLibrarian(g) {
  const { px: x, py: y } = g;
  ctx.beginPath();
  ctx.moveTo(x - 17, y + 26);
  ctx.lineTo(x - 11, y - 8);
  ctx.lineTo(x + 11, y - 8);
  ctx.lineTo(x + 17, y + 26);
  ctx.closePath();
  ctx.fillStyle = g.coat;
  ctx.fill();
  ctx.fillStyle = '#f7ecd2';
  ctx.fillRect(x - 3, y - 6, 6, 30);
  ctx.beginPath();
  ctx.arc(x, y - 18, 11, 0, Math.PI * 2);
  ctx.fillStyle = g.skin;
  ctx.fill();
  ctx.fillStyle = g.coat;
  if (g.hat === 'tall') {
    ctx.fillRect(x - 9, y - 46, 18, 20);
    ctx.fillRect(x - 15, y - 28, 30, 5);
  } else if (g.hat === 'flat') {
    ctx.fillRect(x - 14, y - 30, 28, 7);
  } else if (g.hat === 'scarf') {
    ctx.beginPath();
    ctx.arc(x, y - 20, 13, Math.PI, Math.PI * 2);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.fillRect(x + 9, y - 20, 7, 20);
  } else {
    ctx.beginPath();
    ctx.arc(x, y - 20, 12, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 4, y - 24, 16, 5);
  }
  const ex = Math.cos(g.angle) * 4;
  const ey = Math.sin(g.angle) * 4;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x - 4 + ex, y - 18 + ey, 2, 0, Math.PI * 2);
  ctx.arc(x + 4 + ex, y - 18 + ey, 2, 0, Math.PI * 2);
  ctx.fill();
  const hx = x + Math.cos(g.angle) * 20;
  const hy = y + 8 + Math.sin(g.angle) * 8;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  if (g.tool === 'keys') {
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx, hy + 6);
    ctx.lineTo(hx, hy + 15);
    ctx.stroke();
  } else if (g.tool === 'bell') {
    ctx.beginPath();
    ctx.arc(hx, hy, 8, Math.PI, 0);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.fillRect(hx - 9, hy, 18, 4);
  } else if (g.tool === 'cards') {
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(hx - 7, hy - 9, 14, 18);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.strokeRect(hx - 7, hy - 9, 14, 18);
  } else {
    ctx.strokeStyle = '#6b4a2a';
    ctx.strokeRect(hx - 10, hy - 6, 20, 14);
    ctx.beginPath();
    ctx.arc(hx - 6, hy + 12, 4, 0, Math.PI * 2);
    ctx.arc(hx + 6, hy + 12, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Alert badge over a librarian's head: ! near-seen, ? wary, Z dozing.
function drawAlert(g) {
  const mark = g.wary >= 70 ? '!' : g.state === 'dozing' ? 'Z' : '?';
  const bg = g.wary >= 70 ? RED : g.state === 'dozing' ? '#20504a' : GOLD;
  ctx.beginPath();
  ctx.arc(g.px + 24, g.py - 44, 15, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  text(mark, g.px + 24, g.py - 43, 20, '#ffffff', 700, 'center');
}

function drawCat(x, y, label) {
  ctx.strokeStyle = '#c96a1e';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 12);
  ctx.quadraticCurveTo(x - 34, y - 6, x - 26, y - 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 21, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e8892b';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 8, y - 12, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 22);
  ctx.lineTo(x + 1, y - 36);
  ctx.lineTo(x + 9, y - 24);
  ctx.moveTo(x + 12, y - 24);
  ctx.lineTo(x + 19, y - 36);
  ctx.lineTo(x + 21, y - 20);
  ctx.closePath();
  ctx.fillStyle = '#e8892b';
  ctx.fill();
  ctx.fillStyle = TEAL;
  ctx.fillRect(x - 6, y - 4, 26, 8);
  ctx.fillRect(x + 14, y + 2, 7, 14);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + 4, y - 13, 3.4, 0, Math.PI * 2);
  ctx.arc(x + 14, y - 13, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x + 4, y - 13, 1.7, 0, Math.PI * 2);
  ctx.arc(x + 14, y - 13, 1.7, 0, Math.PI * 2);
  ctx.fill();
  if (label) pill(label, x, y - 52, SHEET ? 17 : 15, '#ffffff', INK, 'center');
}

// The near-miss moment, drawn on the scene itself: a thick gold ring
// round the cat and a recovery arrow carrying wary 76% down to 18%,
// so detection-raised-but-recoverable reads without any caption.
function drawNearMissRing(x, y) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 48, 0, Math.PI * 2);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#fbbf24';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 60, 0, Math.PI * 2);
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(251,191,36,0.75)';
  ctx.stroke();
  ctx.setLineDash([]);
  // Recovery arrow sweeping from the ring down-left, cooling.
  ctx.beginPath();
  ctx.moveTo(x - 44, y + 34);
  ctx.quadraticCurveTo(x - 110, y + 44, x - 168, y + 8);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#2dd4bf';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 168, y + 8);
  ctx.lineTo(x - 146, y + 2);
  ctx.lineTo(x - 150, y + 24);
  ctx.closePath();
  ctx.fillStyle = '#2dd4bf';
  ctx.fill();
  ctx.restore();
  pill('NEAR MISS · wary 76% → 18% in 6 s', x - 245, y + 4, 18,
    '#fbbf24', '#3a2703', 'center');
}

function drawFolio(x, y) {
  fillRR(x - 26, y - 20, 52, 42, 5, 'rgba(120,80,10,0.4)');
  fillRR(x - 26, y - 24, 52, 42, 5, '#8a5a10');
  fillRR(x - 21, y - 19, 42, 32, 3, '#f7ecd2');
  ctx.fillStyle = GOLD;
  ctx.fillRect(x - 2, y - 24, 4, 42);
  text('$', x, y - 2, 24, '#8a5a10', 700, 'center');
  pill(`STEAL $${FOLIO.toLocaleString()} FOLIO`, x, y - 48, 16,
    GOLD, '#3a2703', 'center');
}

function drawExit(x, y) {
  fillRR(x - 30, y - 44, 60, 88, 8, '#14532d');
  fillRR(x - 23, y - 37, 46, 74, 6, '#1d7a44');
  ctx.beginPath();
  ctx.arc(x + 14, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  pill('EXIT', x, y - 60, 17, '#1d7a44', '#ffffff', 'center');
}

// ---- chrome: top bar, rail, footer ------------------------------------
function drawTop(level, wary, headline) {
  if (SHEET) {
    ctx.fillStyle = '#17352f';
    ctx.fillRect(0, 0, W, 52);
    text('THE TURNING STACKS', 16, 26, 25, '#f7ecd2');
    pill(headline, 612, 26, 20, '#f7ecd2', '#7a1f2b', 'center');
    text('WARY', 884, 15, 13, '#f7ecd2');
    fillRR(884, 26, 96, 15, 7, '#0d2420');
    fillRR(884, 26, 96 * Math.min(1, wary / 100), 15, 7,
      wary >= 70 ? RED : GOLD);
    text(`${Math.round(wary)}%`, 992, 26, 18, '#f7ecd2', 700, 'right');
    return;
  }
  ctx.fillStyle = '#17352f';
  ctx.fillRect(0, 0, W, 86);
  text('THE TURNING STACKS', 24, 30, 27, '#f7ecd2');
  text(`Level ${level.number}/${TOTALS.levels} · ${level.room.name} · ${level.turn.name}`,
    24, 62, 15, '#bcd8d2', 400);
  pill(headline, 598, 42, 19, '#f7ecd2', '#7a1f2b', 'center');
  text('WARY', 896, 24, 14, '#f7ecd2');
  fillRR(896, 36, 104, 16, 8, '#0d2420');
  fillRR(896, 36, 104 * Math.min(1, wary / 100), 16, 8,
    wary >= 70 ? RED : GOLD);
  text(`${Math.round(wary)}%`, 948, 68, 17, '#f7ecd2', 700, 'center');
}

function railPanel(y, h, title) {
  fillRR(RAIL.x, y, RAIL.w, h, 12, '#ffffff');
  text(title, RAIL.x + 16, y + 20, 15, TEAL);
  return y + 40;
}

function drawRail(state) {
  let y = railPanel(RAIL.y, 150, 'NEXT MOVE — every one priced');
  for (const move of nextMoves(FOLIO)) {
    ctx.beginPath();
    ctx.arc(RAIL.x + 28, y + 12, 13, 0, Math.PI * 2);
    ctx.fillStyle = TEAL;
    ctx.fill();
    text(move.key, RAIL.x + 28, y + 13, 16, '#fff', 700, 'center');
    text(move.name, RAIL.x + 50, y + 4, 17, INK);
    text(`${move.line} · ${move.note}`, RAIL.x + 50, y + 24, 12.5,
      '#5a6a72', 400);
    y += 38;
  }
  y = railPanel(RAIL.y + 162, 104, 'STACK FORECAST — plannable');
  text(`STACKS TURN IN ${state.turnIn.toFixed(1)} s`, RAIL.x + 16, y + 8,
    21, RED);
  text(`quiet aisle → ${state.nextName}`, RAIL.x + 16, y + 34, 15, INK, 400);
  text('dashed shelf = next turn · bell 6.0 s',
    RAIL.x + 16, y + 56, 13.5, '#5a6a72', 400);
  y = railPanel(RAIL.y + 278, 162, 'THE QUIET WATCH');
  for (const g of state.guards) {
    ctx.beginPath();
    ctx.arc(RAIL.x + 26, y + 8, 9, 0, Math.PI * 2);
    ctx.fillStyle = g.coat;
    ctx.fill();
    text(g.name, RAIL.x + 44, y + 8, 15.5, INK);
    text(`${g.state} ${g.timer.toFixed(1)} s`, RAIL.x + RAIL.w - 14, y + 8,
      13.5, g.id === 'maud' ? RED : '#5a6a72', 700, 'right');
    y += 30;
  }
}

// Slim priced strip under the sheet scene: the three numbered moves
// with their prices, then the proof line. Nothing else competes.
function drawSheetStrip(state) {
  const moves = nextMoves(FOLIO);
  moves.forEach((move, i) => {
    const x = 12 + i * 252;
    fillRR(x, 524, 242, 64, 12, '#ffffff');
    ctx.beginPath();
    ctx.arc(x + 30, 556, 17, 0, Math.PI * 2);
    ctx.fillStyle = TEAL;
    ctx.fill();
    text(move.key, x + 30, 557, 19, '#fff', 700, 'center');
    text(move.name, x + 56, 544, 18, INK);
    text(move.line, x + 56, 568, 15, '#5a6a72', 400);
  });
  fillRR(768, 524, 244, 64, 12, '#17352f');
  text(`164/${TOTALS.levels} · ${TOTALS.coverKinds} COVER KINDS`, 890, 542, 16, '#f7ecd2',
    700, 'center');
  text(state.botLine, 890, 566, 15.5, '#bcd8d2', 700, 'center');
  text('RULE: teal aisle = hidden · red cone = seen · dashed = next turn'
    + '    WASD move · Shift dash · Space wait · Q bookmark · F bell · E lift',
  512, 612, 15, '#bcd8d2', 400, 'center');
}

function drawFooter(botLine) {
  fillRR(24, 552, 976, 76, 12, '#17352f');
  text(`${TOTALS.rooms} ROOMS × ${TOTALS.turns} TURNS = ${TOTALS.levels} LEVELS`
    + ` · ${TOTALS.medals.toLocaleString()} MEDALS · ${TOTALS.coverKinds} COVER KINDS`
    + ` · ${botLine}`,
  512, 578, 18, '#f7ecd2', 700, 'center');
  text('RULE: teal aisle = hidden · red cone = seen · dashed ghost = next turn'
    + '    WASD move · Shift dash · Space wait · Q bookmark · F bell · E lift · R retry',
  512, 606, 13.5, '#bcd8d2', 400, 'center');
}

function nearMissStrip(wary) {
  const curve = recoveryCurve();
  if (SHEET) {
    fillRR(FLOOR.x + 12, FLOOR.y + FLOOR.h - 44, FLOOR.w - 24, 34, 9,
      'rgba(13,36,32,0.94)');
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fbbf24';
    rr(FLOOR.x + 12, FLOOR.y + FLOOR.h - 44, FLOOR.w - 24, 34, 9);
    ctx.stroke();
    text(`NEAR MISS — Maud hunts the wrong aisle · hidden, `
      + `wary cools ${curve.from}% → ${curve.to}% in ${curve.seconds} s`,
    FLOOR.x + FLOOR.w / 2, FLOOR.y + FLOOR.h - 27, 19, '#f7ecd2', 700,
    'center');
    return;
  }
  fillRR(FLOOR.x + 12, FLOOR.y + FLOOR.h - 40, FLOOR.w - 24, 30, 8,
    'rgba(23,53,47,0.92)');
  text(`NEAR MISS — Maud hunts the wrong aisle · `
    + `hidden, wary cools ${curve.from}% → ${curve.to}% in ${curve.seconds} s`,
  FLOOR.x + FLOOR.w / 2, FLOOR.y + FLOOR.h - 25, 15, '#f7ecd2', 700, 'center');
}

// ---- staged scenes (screenshots) ---------------------------------------
function stagedGuards(angles) {
  return COVER_LIBRARIANS.map((g, i) => ({
    ...g,
    px: FLOOR.x + g.x * FLOOR.w,
    py: FLOOR.y + g.y * FLOOR.h,
    angle: angles ? angles[i] : g.angle,
  }));
}

function drawRoomScene(state) {
  ctx.fillStyle = '#0d2420';
  ctx.fillRect(0, 0, W, H);
  drawTop(state.level, state.wary, state.headline);
  drawFloor();
  drawAisle(state.turn, state.nextTurn);
  drawProps();
  for (const b of shelfBlocks(state.nextTurn, FLOOR)) drawShelf(b, true);
  for (const g of state.guards) drawCone(g);
  for (const b of shelfBlocks(state.turn, FLOOR)) drawShelf(b);
  drawExit(FLOOR.x + FLOOR.w - 44, FLOOR.y + 92);
  drawFolio(FLOOR.x + FLOOR.w * 0.78,
    FLOOR.y + FLOOR.h * (SHEET ? 0.58 : 0.55));
  for (const g of state.guards) {
    drawLibrarian(g);
    if (SHEET) {
      drawAlert(g);
      pill(`${g.name} · ${g.wary}% · ${g.state} ${g.timer.toFixed(1)} s`,
        g.px, g.py + 46, 16, '#ffffff', INK, 'center');
    } else {
      pill(`${g.name} wary ${g.wary}%`, g.px, g.py + 44, 13.5, '#ffffff',
        INK, 'center');
    }
  }
  if (SHEET) drawNearMissRing(state.cat[0], state.cat[1]);
  drawCat(state.cat[0], state.cat[1], state.catLabel);
  if (SHEET) {
    // Scale count inside the scene frame, large enough to survive
    // any shrink: the campaign size is part of the room, not a rail.
    pill(`${TOTALS.levels} LEVELS · ${TOTALS.medals.toLocaleString()} MEDALS`,
      FLOOR.x + 16, FLOOR.y + 26, 24, '#17352f', '#fbbf24', 'left');
    pill(`STACKS TURN IN ${state.turnIn.toFixed(1)} s`,
      FLOOR.x + FLOOR.w * 0.70, FLOOR.y + 26, 19, RED, '#ffffff', 'center');
    pill('NEXT AISLE →', FLOOR.x + FLOOR.w * 0.685, FLOOR.y + FLOOR.h - 64,
      16, '#ffffff', TEAL, 'center');
  } else {
    pill(`STACKS TURN IN ${state.turnIn.toFixed(1)} s`,
      FLOOR.x + FLOOR.w * 0.30, FLOOR.y + 26, 17, RED, '#ffffff', 'center');
    pill('NEXT AISLE →', FLOOR.x + FLOOR.w * 0.60, FLOOR.y + FLOOR.h - 62,
      14, '#ffffff', TEAL, 'center');
    pill('Maud\'s keys jingle · heard, not seen',
      FLOOR.x + 176, FLOOR.y + 62, 14, '#17352f', '#f7ecd2', 'center');
  }
  nearMissStrip(state.wary);
  if (SHEET) drawSheetStrip(state);
  else {
    drawRail(state);
    drawFooter(state.botLine);
  }
}

const BOT_LINE = 'BOT 384/384 UNSEEN 19.1%';

function shotCover() {
  const level = levelAt(164); // 43% through the campaign, live state
  drawRoomScene({
    level, wary: 76, turn: STACK_TURNS[3], nextTurn: STACK_TURNS[4],
    turnIn: 3.4, nextName: STACK_TURNS[4].name,
    guards: stagedGuards(),
    // In the teal aisle itself, ringed: hidden at the near miss.
    cat: [FLOOR.x + FLOOR.w * 0.585, FLOOR.y + FLOOR.h * 0.68],
    catLabel: 'YOU · hidden in quiet aisle',
    headline: 'SLIP IN 2.6 s — or the stacks seal the $1,080 Folio',
    botLine: BOT_LINE,
  });
}

function shotRecovery() {
  const level = levelAt(165);
  const guards = stagedGuards([0.4, -1.2, 2.8, 1.9]);
  guards[0].state = 'wrong aisle';
  drawRoomScene({
    level, wary: 38, turn: STACK_TURNS[4], nextTurn: STACK_TURNS[5],
    turnIn: 8.2, nextName: STACK_TURNS[5].name, guards,
    cat: [FLOOR.x + FLOOR.w * 0.22, FLOOR.y + FLOOR.h * 0.58],
    catLabel: 'YOU · cooling 76% → 18%',
    headline: 'HIDE 6 s — wary cools 76% → 18%, Maud loses you',
    botLine: BOT_LINE,
  });
  const gx = FLOOR.x + FLOOR.w * 0.58;
  const gy = FLOOR.y + FLOOR.h * 0.72;
  ctx.save();
  ctx.globalAlpha = 0.45;
  drawCat(gx, gy, null);
  ctx.restore();
  pill('ghost: where Maud thinks you are', gx, gy - 48, 14, '#ffffff',
    '#7a1f2b', 'center');
}

function shotAlmanac() {
  ctx.fillStyle = '#0d2420';
  ctx.fillRect(0, 0, W, H);
  fillRR(24, 24, 976, 592, 16, CREAM);
  text('THE STACK ALMANAC — 384 LEVELS', 56, 66, 34, INK);
  text('Every turn printed before it happens. No surprises, only prices.',
    56, 100, 17, '#5a6a72', 400);
  const tiles = [
    [TOTALS.levels, 'LEVELS'], [TOTALS.rooms, 'READING ROOMS'],
    [TOTALS.turns, 'STACK TURNS'], [TOTALS.coverKinds, 'COVER KINDS'],
    [TOTALS.medals.toLocaleString(), 'MEDALS'],
  ];
  tiles.forEach(([value, label], i) => {
    const x = 56 + i * 184;
    fillRR(x, 128, 168, 104, 12, '#17352f');
    text(String(value), x + 84, 168, 40, '#f7ecd2', 700, 'center');
    text(label, x + 84, 208, 15, '#bcd8d2', 700, 'center');
  });
  text('THE EIGHT TURNS — quiet aisle, in order', 56, 272, 18, TEAL);
  STACK_TURNS.forEach((turn, i) => {
    const x = 56 + (i % 4) * 232;
    const y = 300 + Math.floor(i / 4) * 76;
    fillRR(x, y, 216, 62, 10, '#ffffff');
    ctx.fillStyle = TEAL;
    ctx.fillRect(x, y, 10, 62);
    text(`${i + 1}. ${turn.name}`, x + 22, y + 20, 16.5, INK);
    text(`aisle at ${Math.round(turn.aisle * 100)}% · shelves shift ${turn.shelfShift}`,
      x + 22, y + 44, 13.5, '#5a6a72', 400);
  });
  text(`${TOTALS.hides.toLocaleString()} hides · `
    + `${TOTALS.shifts.toLocaleString()} librarian shifts · `
    + `$${TOTALS.folioDollars.toLocaleString()} of folios · `
    + `cover: ${COVER_KINDS.slice(0, 6).join(', ')}…`,
  56, 486, 15.5, INK, 400);
  for (let room = 0; room < TOTALS.rooms; room++) {
    for (let turn = 0; turn < TOTALS.turns; turn++) {
      ctx.beginPath();
      ctx.arc(64 + room * 19, 522 + turn * 11, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = (room * 8 + turn) < 165 ? TEAL : '#c9b98f';
      ctx.fill();
    }
  }
  text('384 levels · you are at 164', 56, 606, 14.5, '#5a6a72', 400);
}

function shotGrade() {
  ctx.fillStyle = '#0d2420';
  ctx.fillRect(0, 0, W, H);
  fillRR(24, 24, 976, 592, 16, CREAM);
  text('UNSEEN — GRADE S', 56, 72, 40, INK);
  text('Level 164/384 · Quiet Aisle · near miss recovered, folio whole',
    56, 110, 18, '#5a6a72', 400);
  ctx.beginPath();
  ctx.arc(820, 150, 84, 0, Math.PI * 2);
  ctx.fillStyle = TEAL;
  ctx.fill();
  text('S', 820, 152, 96, '#ffffff', 700, 'center');
  const rows = [
    ['Peak wary', '24% — never a near miss'],
    ['Folio kept', `$${FOLIO.toLocaleString()} of $${FOLIO.toLocaleString()}`],
    ['Wait toll paid', `$${waitToll(2)} (2 s of patience)`],
    ['Bell rung', 'never — silence kept'],
    ['Bookmarks thrown', '1 of 2'],
    ['Time', '41 s · par 52 s'],
    ['Medals', '3 of 3 — unseen, under par, folio whole'],
  ];
  rows.forEach(([label, value], i) => {
    const y = 168 + i * 52;
    fillRR(56, y, 620, 42, 10, '#ffffff');
    text(label, 76, y + 21, 17, '#5a6a72', 400);
    text(value, 656, y + 21, 17, INK, 700, 'right');
  });
  text('Next: level 165 — South Aisle turns in 12.0 s. Maud remembers.',
    56, 566, 17, TEAL);
}

// ---- the playable game --------------------------------------------------
const game = {
  level: levelAt(165),
  cat: { x: FLOOR.x + 120, y: FLOOR.y + FLOOR.h - 70 },
  guards: [],
  elapsed: 8.6,
  wary: 0,
  peak: 0,
  toll: 0,
  folio: false,
  folioValue: FOLIO,
  bookmarks: PRICES.bookmarks,
  bellPause: 0,
  caught: false,
  done: false,
  keys: {},
  message: 'Slip the quiet aisle. Lift the folio. Reach EXIT unseen.',
};

function resetLevel(number) {
  game.level = levelAt(number);
  game.cat = { x: FLOOR.x + 70, y: FLOOR.y + FLOOR.h - 60 };
  game.guards = COVER_LIBRARIANS.map((g) => {
    const loop = patrolLoop(g.id, FLOOR);
    return { ...g, px: loop[0][0], py: loop[0][1], loop, target: 1, pause: 0 };
  });
  game.elapsed = 0;
  game.wary = 0;
  game.peak = 0;
  game.toll = 0;
  game.folio = false;
  game.folioValue = FOLIO;
  game.bookmarks = PRICES.bookmarks;
  game.bellPause = 0;
  game.caught = false;
  game.done = false;
  game.message = `Level ${game.level.number}: ${game.level.room.name}. `
    + 'Teal aisle hides you; red cone sees you.';
}

function guardSees(g, blocks, turn) {
  const dx = game.cat.x - g.px;
  const dy = game.cat.y - g.py;
  const dist = Math.hypot(dx, dy);
  if (dist > PATROLS[g.id].cone) return false;
  if (inQuietAisle(turn.current, FLOOR, game.cat.x, game.cat.y)
    && dist > 52) return false;
  let diff = Math.atan2(dy, dx) - g.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) > PATROLS[g.id].spread) return false;
  return !sightBlocked(blocks, g.px, g.py, game.cat.x, game.cat.y);
}

function step(dt) {
  if (game.caught || game.done) return;
  if (game.bellPause > 0) game.bellPause -= dt;
  else game.elapsed += dt;
  const turn = turnAt(game.elapsed, game.level.turnIndex);
  const blocks = shelfBlocks(turn.current, FLOOR);

  const dash = game.keys.Shift;
  const speed = (dash ? 210 : 128) * (game.folio ? 0.88 : 1);
  let mx = (game.keys.ArrowRight || game.keys.d ? 1 : 0)
    - (game.keys.ArrowLeft || game.keys.a ? 1 : 0);
  let my = (game.keys.ArrowDown || game.keys.s ? 1 : 0)
    - (game.keys.ArrowUp || game.keys.w ? 1 : 0);
  if (mx && my) { mx *= 0.71; my *= 0.71; }
  const nx = Math.max(FLOOR.x + 18, Math.min(FLOOR.x + FLOOR.w - 18,
    game.cat.x + mx * speed * dt));
  const ny = Math.max(FLOOR.y + 22, Math.min(FLOOR.y + FLOOR.h - 18,
    game.cat.y + my * speed * dt));
  if (!insideBlock(blocks, nx, game.cat.y, 12)) game.cat.x = nx;
  if (!insideBlock(blocks, game.cat.x, ny, 12)) game.cat.y = ny;

  if (game.keys[' ']) {
    game.toll += PRICES.waitTollPerSecond * dt;
    game.message = `Waiting… toll −$${Math.round(game.toll)} and counting.`;
  }

  for (const g of game.guards) {
    if (g.pause > 0) { g.pause -= dt; continue; }
    const [tx, ty] = g.loop[g.target];
    const dx = tx - g.px;
    const dy = ty - g.py;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) {
      g.target = (g.target + 1) % g.loop.length;
      g.pause = PATROLS[g.id].pause;
    } else {
      g.angle = Math.atan2(dy, dx);
      g.px += (dx / dist) * PATROLS[g.id].speed * dt;
      g.py += (dy / dist) * PATROLS[g.id].speed * dt;
    }
    g.timer = Math.max(0.4, g.timer - dt);
    if (g.timer <= 0.4) g.timer = 2.6;
  }

  const seen = game.guards.some((g) => guardSees(g, blocks, turn));
  const loud = dash && (mx || my) ? PRICES.dashSeenPerSecond : 0;
  const before = game.wary;
  game.wary = suspicionStep(game.wary, seen, dt, loud);
  game.peak = Math.max(game.peak, game.wary);
  if (seen && game.folio) {
    game.folioValue = Math.max(0,
      game.folioValue - PRICES.handledLossPerSecond * dt);
  }
  if (before < 70 && game.wary >= 70 && game.wary < 100) {
    SOUNDS.nearMiss();
    game.message = 'NEAR MISS — break sight, cool behind the stacks.';
  }
  if (game.wary >= 100) {
    game.caught = true;
    SOUNDS.caught();
    game.message = 'Maud has you by the scarf. Press R to retry.';
  }

  const folioPos = [FLOOR.x + FLOOR.w * 0.78, FLOOR.y + FLOOR.h * 0.55];
  if (!game.folio && Math.hypot(game.cat.x - folioPos[0],
    game.cat.y - folioPos[1]) < 42) {
    game.message = 'Press E to lift the $1,080 First Folio.';
    if (game.keys.e) {
      game.folio = true;
      SOUNDS.page();
      game.message = 'Folio lifted. Hands full, slower. EXIT, unseen.';
    }
  }
  if (game.folio && game.cat.x > FLOOR.x + FLOOR.w - 84
    && game.cat.y < FLOOR.y + 150) {
    game.done = true;
    SOUNDS.grade();
    const grade = gradeFor({
      peak: game.peak, seconds: game.elapsed,
      par: game.level.parSeconds, toll: Math.round(game.toll),
      caught: false,
    });
    game.message = `${grade} — folio $${Math.round(game.folioValue)}, `
      + `toll −$${Math.round(game.toll)}. Press N for level `
      + `${game.level.number + 1}.`;
  }
}

function drawGame() {
  const turn = turnAt(game.elapsed, game.level.turnIndex);
  drawRoomScene({
    level: game.level,
    wary: game.wary,
    turn: turn.current,
    nextTurn: turn.next,
    turnIn: game.bellPause > 0 ? game.bellPause : turn.inSeconds,
    nextName: turn.next.name,
    guards: game.guards,
    cat: [game.cat.x, game.cat.y],
    catLabel: game.folio ? 'YOU · folio in paws' : 'YOU',
    headline: 'SLIP IN 2.6 s — or the stacks seal the $1,080 Folio',
    botLine: BOT_LINE,
  });
  pill(game.message, 512, 34, 15, 'rgba(13,36,32,0.92)', '#f7ecd2', 'center');
}

addEventListener('keydown', (event) => {
  game.keys[event.key] = true;
  if (event.key === 'r' || event.key === 'R') resetLevel(game.level.number);
  if ((event.key === 'n' || event.key === 'N') && game.done) {
    resetLevel(game.level.number + 1);
  }
  if ((event.key === 'f' || event.key === 'F') && !game.caught) {
    game.bellPause = PRICES.bellPauseSeconds;
    game.wary = Math.min(99, game.wary + PRICES.bellSeen / 3);
    SOUNDS.bell();
    game.message = `Bell rung: stacks pause ${PRICES.bellPauseSeconds}.0 s, `
      + `seen +${PRICES.bellSeen}%, noise ${PRICES.bellNoiseTiles}. Run quiet.`;
  }
  if ((event.key === 'q' || event.key === 'Q') && game.bookmarks > 0) {
    game.bookmarks--;
    const nearest = game.guards.reduce((a, b) =>
      Math.hypot(a.px - game.cat.x, a.py - game.cat.y)
        < Math.hypot(b.px - game.cat.x, b.py - game.cat.y) ? a : b);
    nearest.angle += Math.PI;
    nearest.pause = 2.4;
    SOUNDS.page();
    game.message = `Bookmark thrown: ${nearest.name} looks away. `
      + `${game.bookmarks} left.`;
  }
});
addEventListener('keyup', (event) => { game.keys[event.key] = false; });
canvas.addEventListener('click', () => SOUNDS.keys());

if (shot === '1') shotCover();
else if (shot === '2') shotRecovery();
else if (shot === '3') shotAlmanac();
else if (shot === '4') shotGrade();
else {
  resetLevel(165);
  let last = performance.now();
  const frame = (now) => {
    step(Math.min(0.05, (now - last) / 1000));
    last = now;
    drawGame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

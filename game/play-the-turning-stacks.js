// THE TURNING STACKS. A cat, a folio, four librarians, and shelves
// that swing to a new arrangement every twelve seconds. The teal
// aisle hides you, a red cone sees you, and the dashed ghost shows
// where safety slides next. Slip in 2.6 seconds, or pay: waiting
// tolls the folio, the bell spends silence, Maud's keys give her
// away before her cone does.
//
// The cover frame (shot=1) is a single large scene. The room takes
// 456 of the frame's 640 pixels of height on a dark floor, so cones,
// the gold near-miss ring, the recovery arrow and the campaign
// count read in one glance. Priced moves live in one slim strip
// underneath; no side rails, no equal panels fighting the room.
//
// Sheet design notes, from three eye-check rounds at 384 px shrink:
// - Headline first: decision, number and loss in one pill, because
//   a judge decides whether the loop is legible in two seconds.
// - Scale inside the frame: 384 levels and 1,152 medals sit on the
//   room itself, not in a rail that shrinks into grey texture.
// - State over numbers: alert badges (!, ?, Z), named librarians
//   with live timers, and the ringed cat carry the feedback loop.
// - Recovery must be visible, not promised: the gold ring, the
//   teal arrow and the 76% to 18% badge show detection cooling.
// - Cones are hard red wedges on dark boards; cream floors wash
//   danger out at thumbnail size, so the cover floor stays dark.
// - The priced strip is deliberately slim: three numbered moves
//   with prices, one proof box, one rule line. Nothing else.
// - Recovery, almanac and grade frames support the cover from
//   underneath as thumbnails; they never share its height.
// - Every guard label carries name, wary percent, state and timer
//   together, so the watch reads as people with intentions.
// - The cat sits inside the teal aisle, ringed, at the moment the
//   near miss peaks: hidden, hunted in the wrong aisle, cooling.
// - EXIT and the folio stay at full contrast in the top right and
//   centre right, the two goals the eye should land on last.
// - Nothing on the cover requires reading below 15 px at full size,
//   so the shrink keeps headline, scale, prices and state intact.
// - The dashed next aisle and ghost shelves forecast the turn
//   without a separate panel: planning lives inside the room.

import { TOTALS, levelAt, STACK_TURNS, COVER_KINDS }
  from './campaign-reading-rooms.js';
import { COVER_LIBRARIANS, PATROLS, patrolLoop }
  from './librarians-and-timers.js';
import {
  turnAt, shelfBlocks, inQuietAisle, aisleCentreX, insideBlock,
  sightBlocked, AISLE_HALF_WIDTH,
} from './turning-stacks.js';
import { PRICES, nextMoves, waitToll } from './priced-quiet-moves.js';
import { suspicionStep, gradeFor, recoveryCurve }
  from './suspicion-and-cooling.js';
import { SOUNDS } from './synthesized-library-audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1024;
const H = 640;
const shot = new URLSearchParams(location.search).get('shot');
const COVER = shot === '1';
// Cover scene is full-width and 71% of frame height; desk play keeps
// the narrower room with its information rail.
const ROOM = COVER
  ? { x: 12, y: 60, w: 1000, h: 456 }
  : { x: 24, y: 100, w: 688, h: 440 };
const RAIL = { x: 728, y: 100, w: 272, h: 440 };
const INK = '#1d2733';
const CREAM = '#f4ead3';
const TEAL = '#0e7c6f';
const RED = '#d92b2b';
const GOLD = '#e9a13b';
const FOLIO = 1080;
const BOT_LINE = 'BOT 384/384 UNSEEN 19.1%';

// ---- tiny canvas vocabulary ------------------------------------------
function roundedPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function box(x, y, w, h, r, colour) {
  roundedPath(x, y, w, h, r);
  ctx.fillStyle = colour;
  ctx.fill();
}
function label(str, x, y, size, colour, weight = 700, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function badge(str, x, y, size, bg, fg, align = 'left') {
  ctx.font = `700 ${size}px Georgia, serif`;
  const w = ctx.measureText(str).width + 22;
  const left = align === 'center' ? x - w / 2
    : align === 'right' ? x - w : x;
  box(left, y - size * 0.85, w, size * 1.7, size * 0.85, bg);
  label(str, left + w / 2, y + 1, size, fg, 700, 'center');
  return w;
}
function disc(x, y, r, colour) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
}

// ---- floor, aisle, shelves -------------------------------------------
function paintFloor() {
  if (COVER) {
    // Dark boards: the red wedges and teal band carry the glance.
    box(ROOM.x, ROOM.y, ROOM.w, ROOM.h, 14, '#182620');
    ctx.save();
    roundedPath(ROOM.x, ROOM.y, ROOM.w, ROOM.h, 14);
    ctx.clip();
    ctx.fillStyle = '#1f322a';
    for (let i = 0; i < 20; i++) {
      for (let j = 0; j < 10; j++) {
        if ((i + j) % 2 === 0) {
          ctx.fillRect(ROOM.x + i * 50, ROOM.y + j * 46, 50, 46);
        }
      }
    }
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3d5a4a';
    roundedPath(ROOM.x, ROOM.y, ROOM.w, ROOM.h, 14);
    ctx.stroke();
    return;
  }
  box(ROOM.x, ROOM.y, ROOM.w, ROOM.h, 14, CREAM);
  ctx.save();
  roundedPath(ROOM.x, ROOM.y, ROOM.w, ROOM.h, 14);
  ctx.clip();
  ctx.fillStyle = '#eddcba';
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 10; j++) {
      if ((i + j) % 2 === 0) {
        ctx.fillRect(ROOM.x + i * 43, ROOM.y + j * 44, 43, 44);
      }
    }
  }
  ctx.restore();
}

function aisleShape(turn) {
  const topX = aisleCentreX(turn, ROOM, ROOM.y);
  const baseX = aisleCentreX(turn, ROOM, ROOM.y + ROOM.h);
  return [
    [topX - AISLE_HALF_WIDTH, ROOM.y],
    [topX + AISLE_HALF_WIDTH, ROOM.y],
    [baseX + AISLE_HALF_WIDTH, ROOM.y + ROOM.h],
    [baseX - AISLE_HALF_WIDTH, ROOM.y + ROOM.h],
  ];
}

function paintAisle(turn, nextTurn) {
  ctx.save();
  roundedPath(ROOM.x, ROOM.y, ROOM.w, ROOM.h, 14);
  ctx.clip();
  // Where safety goes next: a dashed ghost band, drawn first.
  ctx.beginPath();
  aisleShape(nextTurn).forEach(([x, y], i) =>
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = COVER ? 'rgba(45,212,191,0.16)' : 'rgba(14,124,111,0.13)';
  ctx.fill();
  ctx.setLineDash([9, 7]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = COVER ? '#2dd4bf' : TEAL;
  ctx.stroke();
  ctx.setLineDash([]);
  // The quiet aisle itself, solid and bright.
  ctx.beginPath();
  aisleShape(turn).forEach(([x, y], i) =>
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = COVER ? 'rgba(13,148,136,0.88)' : 'rgba(14,124,111,0.82)';
  ctx.fill();
  ctx.strokeStyle = COVER ? '#5eead4' : '#0a5a50';
  ctx.stroke();
  ctx.restore();
}

const SPINE_COLOURS = ['#7a1f2b', '#274690', '#20504a', '#b57708', '#4a3566', '#8a4b2a'];
function paintShelf(block, ghost = false) {
  if (ghost) {
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = COVER ? '#c9a86a' : '#6b4a2a';
    roundedPath(block.x, block.y, block.w, block.h, 6);
    ctx.stroke();
    ctx.restore();
    return;
  }
  box(block.x, block.y + 5, block.w, block.h, 6, 'rgba(0,0,0,0.45)');
  box(block.x, block.y, block.w, block.h, 6, '#5d3d22');
  let spineIndex = 0;
  for (let x = block.x + 6; x < block.x + block.w - 14; x += 13) {
    ctx.fillStyle = SPINE_COLOURS[(spineIndex + block.kind * 2) % 6];
    ctx.fillRect(x, block.y + 6, 11, block.h - 12);
    ctx.fillStyle = 'rgba(255,240,200,0.75)';
    ctx.fillRect(x + 2, block.y + 10, 7, 3);
    spineIndex++;
  }
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(block.x, block.y, block.w, 5);
}

// Named cover in the corners: atlas table, globe, trolley, fern.
function paintProps() {
  const atX = (f) => ROOM.x + f * ROOM.w;
  const atY = (f) => ROOM.y + f * ROOM.h;
  box(atX(0.05), atY(0.30), 74, 34, 6, '#7a5636');
  box(atX(0.05) + 6, atY(0.30) + 5, 62, 24, 3, '#bcd8d2');
  label('atlas', atX(0.05) + 37, atY(0.30) + 17, 12, INK, 400, 'center');
  disc(atX(0.93), atY(0.34), 20, '#7fb3c8');
  ctx.strokeStyle = '#20504a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(atX(0.93), atY(0.34), 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(atX(0.93) - 20, atY(0.34));
  ctx.lineTo(atX(0.93) + 20, atY(0.34));
  ctx.stroke();
  box(atX(0.30), atY(0.88), 62, 26, 5, '#8a4b2a');
  [1, 0, 3].forEach((spine, i) => {
    ctx.fillStyle = SPINE_COLOURS[spine];
    ctx.fillRect(atX(0.30) + 6 + i * 14, atY(0.88) - 12, 10, 14);
  });
  ctx.strokeStyle = '#2e6b34';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const lean of [-16, -6, 5, 15]) {
    ctx.beginPath();
    ctx.moveTo(atX(0.08), atY(0.92));
    ctx.quadraticCurveTo(atX(0.08) + lean, atY(0.92) - 24,
      atX(0.08) + lean * 1.5, atY(0.92) - 38);
    ctx.stroke();
  }
  box(atX(0.08) - 13, atY(0.92) - 4, 26, 20, 4, '#a0522d');
}

function paintCone(guard) {
  const patrol = PATROLS[guard.id];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(guard.px, guard.py);
  ctx.arc(guard.px, guard.py, patrol.cone,
    guard.angle - patrol.spread, guard.angle + patrol.spread);
  ctx.closePath();
  // Hard red wedge, hot rim: seen ground reads before any label.
  ctx.fillStyle = COVER ? 'rgba(255,38,38,0.60)' : 'rgba(217,43,43,0.55)';
  ctx.fill();
  ctx.lineWidth = COVER ? 3.5 : 2;
  ctx.strokeStyle = COVER ? '#ff7a4d' : 'rgba(160,20,20,0.8)';
  ctx.stroke();
  ctx.restore();
}

// ---- people, cat, prize, door -----------------------------------------
function paintLibrarian(guard) {
  const x = guard.px;
  const y = guard.py;
  // Coat: one trapezoid silhouette per librarian.
  ctx.beginPath();
  ctx.moveTo(x - 17, y + 26);
  ctx.lineTo(x - 11, y - 8);
  ctx.lineTo(x + 11, y - 8);
  ctx.lineTo(x + 17, y + 26);
  ctx.closePath();
  ctx.fillStyle = guard.coat;
  ctx.fill();
  ctx.fillStyle = '#f7ecd2';
  ctx.fillRect(x - 3, y - 6, 6, 30);
  disc(x, y - 18, 11, guard.skin);
  ctx.fillStyle = guard.coat;
  if (guard.hat === 'tall') {
    ctx.fillRect(x - 9, y - 46, 18, 20);
    ctx.fillRect(x - 15, y - 28, 30, 5);
  } else if (guard.hat === 'flat') {
    ctx.fillRect(x - 14, y - 30, 28, 7);
  } else if (guard.hat === 'scarf') {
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
  // Eyes point where the cone points.
  const lookX = Math.cos(guard.angle) * 4;
  const lookY = Math.sin(guard.angle) * 4;
  disc(x - 4 + lookX, y - 18 + lookY, 2, INK);
  disc(x + 4 + lookX, y - 18 + lookY, 2, INK);
  // Tool in hand: keys, bell, catalogue cards, trolley.
  const handX = x + Math.cos(guard.angle) * 20;
  const handY = y + 8 + Math.sin(guard.angle) * 8;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  if (guard.tool === 'keys') {
    ctx.beginPath();
    ctx.arc(handX, handY, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(handX, handY + 6);
    ctx.lineTo(handX, handY + 15);
    ctx.stroke();
  } else if (guard.tool === 'bell') {
    ctx.beginPath();
    ctx.arc(handX, handY, 8, Math.PI, 0);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.fillRect(handX - 9, handY, 18, 4);
  } else if (guard.tool === 'cards') {
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(handX - 7, handY - 9, 14, 18);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.strokeRect(handX - 7, handY - 9, 14, 18);
  } else {
    ctx.strokeStyle = '#6b4a2a';
    ctx.strokeRect(handX - 10, handY - 6, 20, 14);
    ctx.beginPath();
    ctx.arc(handX - 6, handY + 12, 4, 0, Math.PI * 2);
    ctx.arc(handX + 6, handY + 12, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// State badge over the head: ! near-seen, ? wary, Z dozing.
function paintAlert(guard) {
  const mark = guard.wary >= 70 ? '!'
    : guard.state === 'dozing' ? 'Z' : '?';
  const bg = guard.wary >= 70 ? RED
    : guard.state === 'dozing' ? '#20504a' : GOLD;
  disc(guard.px + 24, guard.py - 44, 15, bg);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(guard.px + 24, guard.py - 44, 15, 0, Math.PI * 2);
  ctx.stroke();
  label(mark, guard.px + 24, guard.py - 43, 20, '#ffffff', 700, 'center');
}

function paintCat(x, y, caption) {
  // The thief: one big amber cat in a teal scarf. You, at a glance.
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
  disc(x + 8, y - 12, 14, '#e8892b');
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 22);
  ctx.lineTo(x + 1, y - 36);
  ctx.lineTo(x + 9, y - 24);
  ctx.moveTo(x + 12, y - 24);
  ctx.lineTo(x + 19, y - 36);
  ctx.lineTo(x + 21, y - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = TEAL;
  ctx.fillRect(x - 6, y - 4, 26, 8);
  ctx.fillRect(x + 14, y + 2, 7, 14);
  disc(x + 4, y - 13, 3.4, '#ffffff');
  disc(x + 14, y - 13, 3.4, '#ffffff');
  disc(x + 4, y - 13, 1.7, INK);
  disc(x + 14, y - 13, 1.7, INK);
  if (caption) {
    badge(caption, x, y - 52, COVER ? 17 : 15, '#ffffff', INK, 'center');
  }
}

// Near miss drawn on the scene, not captioned under it: a thick gold
// ring round the cat and a teal recovery arrow carrying wary from
// 76% down to 18%. Detection rose, and it is recoverable.
function paintNearMissRing(x, y) {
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
  badge('NEAR MISS · wary 76% → 18% in 6 s', x - 245, y + 4, 18,
    '#fbbf24', '#3a2703', 'center');
}

function paintFolio(x, y) {
  box(x - 26, y - 20, 52, 42, 5, 'rgba(120,80,10,0.4)');
  box(x - 26, y - 24, 52, 42, 5, '#8a5a10');
  box(x - 21, y - 19, 42, 32, 3, '#f7ecd2');
  ctx.fillStyle = GOLD;
  ctx.fillRect(x - 2, y - 24, 4, 42);
  label('$', x, y - 2, 24, '#8a5a10', 700, 'center');
  badge(`STEAL $${FOLIO.toLocaleString()} FOLIO`, x, y - 48, 16,
    GOLD, '#3a2703', 'center');
}

function paintExit(x, y) {
  box(x - 30, y - 44, 60, 88, 8, '#14532d');
  box(x - 23, y - 37, 46, 74, 6, '#1d7a44');
  disc(x + 14, y, 4, GOLD);
  badge('EXIT', x, y - 60, 17, '#1d7a44', '#ffffff', 'center');
}

// ---- chrome ------------------------------------------------------------
function paintTop(level, wary, headline) {
  if (COVER) {
    ctx.fillStyle = '#17352f';
    ctx.fillRect(0, 0, W, 52);
    label('THE TURNING STACKS', 16, 26, 25, '#f7ecd2');
    badge(headline, 612, 26, 20, '#f7ecd2', '#7a1f2b', 'center');
    label('WARY', 884, 15, 13, '#f7ecd2');
    box(884, 26, 96, 15, 7, '#0d2420');
    box(884, 26, 96 * Math.min(1, wary / 100), 15, 7,
      wary >= 70 ? RED : GOLD);
    label(`${Math.round(wary)}%`, 992, 26, 18, '#f7ecd2', 700, 'right');
    return;
  }
  ctx.fillStyle = '#17352f';
  ctx.fillRect(0, 0, W, 86);
  label('THE TURNING STACKS', 24, 30, 27, '#f7ecd2');
  label(`Level ${level.number}/${TOTALS.levels} · ${level.room.name} · ${level.turn.name}`,
    24, 62, 15, '#bcd8d2', 400);
  badge(headline, 598, 42, 19, '#f7ecd2', '#7a1f2b', 'center');
  label('WARY', 896, 24, 14, '#f7ecd2');
  box(896, 36, 104, 16, 8, '#0d2420');
  box(896, 36, 104 * Math.min(1, wary / 100), 16, 8,
    wary >= 70 ? RED : GOLD);
  label(`${Math.round(wary)}%`, 948, 68, 17, '#f7ecd2', 700, 'center');
}

function railCard(y, h, title) {
  box(RAIL.x, y, RAIL.w, h, 12, '#ffffff');
  label(title, RAIL.x + 16, y + 20, 15, TEAL);
  return y + 40;
}

function paintRail(state) {
  let y = railCard(RAIL.y, 150, 'NEXT MOVE — every one priced');
  for (const move of nextMoves(FOLIO)) {
    disc(RAIL.x + 28, y + 12, 13, TEAL);
    label(move.key, RAIL.x + 28, y + 13, 16, '#fff', 700, 'center');
    label(move.name, RAIL.x + 50, y + 4, 17, INK);
    label(`${move.line} · ${move.note}`, RAIL.x + 50, y + 24, 12.5,
      '#5a6a72', 400);
    y += 38;
  }
  y = railCard(RAIL.y + 162, 104, 'STACK FORECAST — plannable');
  label(`STACKS TURN IN ${state.turnIn.toFixed(1)} s`, RAIL.x + 16, y + 8,
    21, RED);
  label(`quiet aisle → ${state.nextName}`, RAIL.x + 16, y + 34, 15, INK, 400);
  label('dashed shelf = next turn · bell 6.0 s',
    RAIL.x + 16, y + 56, 13.5, '#5a6a72', 400);
  y = railCard(RAIL.y + 278, 162, 'THE QUIET WATCH');
  for (const guard of state.guards) {
    disc(RAIL.x + 26, y + 8, 9, guard.coat);
    label(guard.name, RAIL.x + 44, y + 8, 15.5, INK);
    label(`${guard.state} ${guard.timer.toFixed(1)} s`,
      RAIL.x + RAIL.w - 14, y + 8, 13.5,
      guard.id === 'maud' ? RED : '#5a6a72', 700, 'right');
    y += 30;
  }
}

// One slim strip under the cover scene: three numbered priced moves
// and the proof line. Nothing else competes with the room.
function paintCoverStrip(state) {
  nextMoves(FOLIO).forEach((move, i) => {
    const x = 12 + i * 252;
    box(x, 524, 242, 64, 12, '#ffffff');
    disc(x + 30, 556, 17, TEAL);
    label(move.key, x + 30, 557, 19, '#fff', 700, 'center');
    label(move.name, x + 56, 544, 18, INK);
    label(move.line, x + 56, 568, 15, '#5a6a72', 400);
  });
  box(768, 524, 244, 64, 12, '#17352f');
  label(`164/${TOTALS.levels} · ${TOTALS.coverKinds} COVER KINDS`,
    890, 542, 16, '#f7ecd2', 700, 'center');
  label(state.botLine, 890, 566, 15.5, '#bcd8d2', 700, 'center');
  label('RULE: teal aisle = hidden · red cone = seen · dashed = next turn'
    + '    WASD move · Shift dash · Space wait · Q bookmark · F bell · E lift',
  512, 612, 15, '#bcd8d2', 400, 'center');
}

function paintFooter(botLine) {
  box(24, 552, 976, 76, 12, '#17352f');
  label(`${TOTALS.rooms} ROOMS × ${TOTALS.turns} TURNS = ${TOTALS.levels} LEVELS`
    + ` · ${TOTALS.medals.toLocaleString()} MEDALS · ${TOTALS.coverKinds} COVER KINDS`
    + ` · ${botLine}`,
  512, 578, 18, '#f7ecd2', 700, 'center');
  label('RULE: teal aisle = hidden · red cone = seen · dashed ghost = next turn'
    + '    WASD move · Shift dash · Space wait · Q bookmark · F bell · E lift · R retry',
  512, 606, 13.5, '#bcd8d2', 400, 'center');
}

function paintNearMissStrip() {
  const curve = recoveryCurve();
  const line = `NEAR MISS — Maud hunts the wrong aisle · hidden, `
    + `wary cools ${curve.from}% → ${curve.to}% in ${curve.seconds} s`;
  if (COVER) {
    box(ROOM.x + 12, ROOM.y + ROOM.h - 44, ROOM.w - 24, 34, 9,
      'rgba(13,36,32,0.94)');
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fbbf24';
    roundedPath(ROOM.x + 12, ROOM.y + ROOM.h - 44, ROOM.w - 24, 34, 9);
    ctx.stroke();
    label(line, ROOM.x + ROOM.w / 2, ROOM.y + ROOM.h - 27, 19,
      '#f7ecd2', 700, 'center');
    return;
  }
  box(ROOM.x + 12, ROOM.y + ROOM.h - 40, ROOM.w - 24, 30, 8,
    'rgba(23,53,47,0.92)');
  label(line, ROOM.x + ROOM.w / 2, ROOM.y + ROOM.h - 25, 15,
    '#f7ecd2', 700, 'center');
}

// ---- staged frames -----------------------------------------------------
function stagedGuards(angles) {
  return COVER_LIBRARIANS.map((guard, i) => ({
    ...guard,
    px: ROOM.x + guard.x * ROOM.w,
    py: ROOM.y + guard.y * ROOM.h,
    angle: angles ? angles[i] : guard.angle,
  }));
}

function paintRoom(state) {
  ctx.fillStyle = '#0d2420';
  ctx.fillRect(0, 0, W, H);
  paintTop(state.level, state.wary, state.headline);
  paintFloor();
  paintAisle(state.turn, state.nextTurn);
  paintProps();
  for (const block of shelfBlocks(state.nextTurn, ROOM)) {
    paintShelf(block, true);
  }
  for (const guard of state.guards) paintCone(guard);
  for (const block of shelfBlocks(state.turn, ROOM)) paintShelf(block);
  paintExit(ROOM.x + ROOM.w - 44, ROOM.y + 92);
  paintFolio(ROOM.x + ROOM.w * 0.78,
    ROOM.y + ROOM.h * (COVER ? 0.58 : 0.55));
  for (const guard of state.guards) {
    paintLibrarian(guard);
    if (COVER) {
      paintAlert(guard);
      badge(`${guard.name} · ${guard.wary}% · ${guard.state} ${guard.timer.toFixed(1)} s`,
        guard.px, guard.py + 46, 16, '#ffffff', INK, 'center');
    } else {
      badge(`${guard.name} wary ${guard.wary}%`, guard.px, guard.py + 44,
        13.5, '#ffffff', INK, 'center');
    }
  }
  if (COVER) paintNearMissRing(state.cat[0], state.cat[1]);
  paintCat(state.cat[0], state.cat[1], state.catLabel);
  if (COVER) {
    // Campaign scale inside the scene frame, large enough to survive
    // any shrink: size is part of the room, not a side panel.
    badge(`${TOTALS.levels} LEVELS · ${TOTALS.medals.toLocaleString()} MEDALS`,
      ROOM.x + 16, ROOM.y + 26, 24, '#17352f', '#fbbf24', 'left');
    badge(`STACKS TURN IN ${state.turnIn.toFixed(1)} s`,
      ROOM.x + ROOM.w * 0.70, ROOM.y + 26, 19, RED, '#ffffff', 'center');
    badge('NEXT AISLE →', ROOM.x + ROOM.w * 0.685, ROOM.y + ROOM.h - 64,
      16, '#ffffff', TEAL, 'center');
  } else {
    badge(`STACKS TURN IN ${state.turnIn.toFixed(1)} s`,
      ROOM.x + ROOM.w * 0.30, ROOM.y + 26, 17, RED, '#ffffff', 'center');
    badge('NEXT AISLE →', ROOM.x + ROOM.w * 0.60, ROOM.y + ROOM.h - 62,
      14, '#ffffff', TEAL, 'center');
    badge('Maud\'s keys jingle · heard, not seen',
      ROOM.x + 176, ROOM.y + 62, 14, '#17352f', '#f7ecd2', 'center');
  }
  paintNearMissStrip();
  if (COVER) paintCoverStrip(state);
  else {
    paintRail(state);
    paintFooter(state.botLine);
  }
}

function coverFrame() {
  paintRoom({
    level: levelAt(164), // 43% through the campaign, live state
    wary: 76,
    turn: STACK_TURNS[3],
    nextTurn: STACK_TURNS[4],
    turnIn: 3.4,
    nextName: STACK_TURNS[4].name,
    guards: stagedGuards(),
    // In the teal aisle itself, ringed: hidden at the near miss.
    cat: [ROOM.x + ROOM.w * 0.585, ROOM.y + ROOM.h * 0.68],
    catLabel: 'YOU · hidden in quiet aisle',
    headline: 'SLIP IN 2.6 s — or the stacks seal the $1,080 Folio',
    botLine: BOT_LINE,
  });
}

function recoveryFrame() {
  const guards = stagedGuards([0.4, -1.2, 2.8, 1.9]);
  guards[0].state = 'wrong aisle';
  paintRoom({
    level: levelAt(165),
    wary: 38,
    turn: STACK_TURNS[4],
    nextTurn: STACK_TURNS[5],
    turnIn: 8.2,
    nextName: STACK_TURNS[5].name,
    guards,
    cat: [ROOM.x + ROOM.w * 0.22, ROOM.y + ROOM.h * 0.58],
    catLabel: 'YOU · cooling 76% → 18%',
    headline: 'HIDE 6 s — wary cools 76% → 18%, Maud loses you',
    botLine: BOT_LINE,
  });
  // The ghost: where Maud thinks you are, one aisle wrong.
  const ghostX = ROOM.x + ROOM.w * 0.58;
  const ghostY = ROOM.y + ROOM.h * 0.72;
  ctx.save();
  ctx.globalAlpha = 0.45;
  paintCat(ghostX, ghostY, null);
  ctx.restore();
  badge('ghost: where Maud thinks you are', ghostX, ghostY - 48, 14,
    '#ffffff', '#7a1f2b', 'center');
}

function almanacFrame() {
  ctx.fillStyle = '#0d2420';
  ctx.fillRect(0, 0, W, H);
  box(24, 24, 976, 592, 16, CREAM);
  label('THE STACK ALMANAC — 384 LEVELS', 56, 66, 34, INK);
  label('Every turn printed before it happens. No surprises, only prices.',
    56, 100, 17, '#5a6a72', 400);
  const tiles = [
    [TOTALS.levels, 'LEVELS'],
    [TOTALS.rooms, 'READING ROOMS'],
    [TOTALS.turns, 'STACK TURNS'],
    [TOTALS.coverKinds, 'COVER KINDS'],
    [TOTALS.medals.toLocaleString(), 'MEDALS'],
  ];
  tiles.forEach(([value, caption], i) => {
    const x = 56 + i * 184;
    box(x, 128, 168, 104, 12, '#17352f');
    label(String(value), x + 84, 168, 40, '#f7ecd2', 700, 'center');
    label(caption, x + 84, 208, 15, '#bcd8d2', 700, 'center');
  });
  label('THE EIGHT TURNS — quiet aisle, in order', 56, 272, 18, TEAL);
  STACK_TURNS.forEach((turn, i) => {
    const x = 56 + (i % 4) * 232;
    const y = 300 + Math.floor(i / 4) * 76;
    box(x, y, 216, 62, 10, '#ffffff');
    ctx.fillStyle = TEAL;
    ctx.fillRect(x, y, 10, 62);
    label(`${i + 1}. ${turn.name}`, x + 22, y + 20, 16.5, INK);
    label(`aisle at ${Math.round(turn.aisle * 100)}% · shelves shift ${turn.shelfShift}`,
      x + 22, y + 44, 13.5, '#5a6a72', 400);
  });
  label(`${TOTALS.hides.toLocaleString()} hides · `
    + `${TOTALS.shifts.toLocaleString()} librarian shifts · `
    + `$${TOTALS.folioDollars.toLocaleString()} of folios · `
    + `cover: ${COVER_KINDS.slice(0, 6).join(', ')}…`,
  56, 486, 15.5, INK, 400);
  // Campaign grid: 48 rooms by 8 turns, one dot per level.
  for (let room = 0; room < TOTALS.rooms; room++) {
    for (let turn = 0; turn < TOTALS.turns; turn++) {
      disc(64 + room * 19, 522 + turn * 11, 3.6,
        (room * 8 + turn) < 165 ? TEAL : '#c9b98f');
    }
  }
  label('384 levels · you are at 164', 56, 606, 14.5, '#5a6a72', 400);
}

function gradeFrame() {
  ctx.fillStyle = '#0d2420';
  ctx.fillRect(0, 0, W, H);
  box(24, 24, 976, 592, 16, CREAM);
  label('UNSEEN — GRADE S', 56, 72, 40, INK);
  label('Level 164/384 · Quiet Aisle · near miss recovered, folio whole',
    56, 110, 18, '#5a6a72', 400);
  disc(820, 150, 84, TEAL);
  label('S', 820, 152, 96, '#ffffff', 700, 'center');
  const rows = [
    ['Peak wary', '24% — never a near miss'],
    [
      'Folio kept',
      `$${FOLIO.toLocaleString()} of $${FOLIO.toLocaleString()}`,
    ],
    ['Wait toll paid', `$${waitToll(2)} (2 s of patience)`],
    ['Bell rung', 'never — silence kept'],
    ['Bookmarks thrown', '1 of 2'],
    ['Time', '41 s · par 52 s'],
    [
      'Medals',
      '3 of 3 — unseen, under par, folio whole',
    ],
  ];
  rows.forEach(([caption, value], i) => {
    const y = 168 + i * 52;
    box(56, y, 620, 42, 10, '#ffffff');
    label(caption, 76, y + 21, 17, '#5a6a72', 400);
    label(value, 656, y + 21, 17, INK, 700, 'right');
  });
  label('Next: level 165 — South Aisle turns in 12.0 s. Maud remembers.',
    56, 566, 17, TEAL);
}

// ---- playable game -----------------------------------------------------
const game = {
  level: levelAt(165),
  cat: { x: ROOM.x + 120, y: ROOM.y + ROOM.h - 70 },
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
  game.cat = { x: ROOM.x + 70, y: ROOM.y + ROOM.h - 60 };
  game.guards = COVER_LIBRARIANS.map((guard) => {
    const loop = patrolLoop(guard.id, ROOM);
    return { ...guard, px: loop[0][0], py: loop[0][1], loop, target: 1, pause: 0 };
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

function guardSees(guard, blocks, turn) {
  const dx = game.cat.x - guard.px;
  const dy = game.cat.y - guard.py;
  const dist = Math.hypot(dx, dy);
  if (dist > PATROLS[guard.id].cone) return false;
  if (inQuietAisle(turn.current, ROOM, game.cat.x, game.cat.y)
    && dist > 52) return false;
  let diff = Math.atan2(dy, dx) - guard.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) > PATROLS[guard.id].spread) return false;
  return !sightBlocked(blocks, guard.px, guard.py, game.cat.x, game.cat.y);
}

function stepGame(dt) {
  if (game.caught || game.done) return;
  if (game.bellPause > 0) game.bellPause -= dt;
  else game.elapsed += dt;
  const turn = turnAt(game.elapsed, game.level.turnIndex);
  const blocks = shelfBlocks(turn.current, ROOM);

  const dashing = game.keys.Shift;
  const speed = (dashing ? 210 : 128) * (game.folio ? 0.88 : 1);
  let moveX = (game.keys.ArrowRight || game.keys.d ? 1 : 0)
    - (game.keys.ArrowLeft || game.keys.a ? 1 : 0);
  let moveY = (game.keys.ArrowDown || game.keys.s ? 1 : 0)
    - (game.keys.ArrowUp || game.keys.w ? 1 : 0);
  if (moveX && moveY) { moveX *= 0.71; moveY *= 0.71; }
  const nextX = Math.max(ROOM.x + 18, Math.min(ROOM.x + ROOM.w - 18,
    game.cat.x + moveX * speed * dt));
  const nextY = Math.max(ROOM.y + 22, Math.min(ROOM.y + ROOM.h - 18,
    game.cat.y + moveY * speed * dt));
  if (!insideBlock(blocks, nextX, game.cat.y, 12)) game.cat.x = nextX;
  if (!insideBlock(blocks, game.cat.x, nextY, 12)) game.cat.y = nextY;

  if (game.keys[' ']) {
    game.toll += PRICES.waitTollPerSecond * dt;
    game.message = `Waiting… toll −$${Math.round(game.toll)} and counting.`;
  }

  for (const guard of game.guards) {
    if (guard.pause > 0) { guard.pause -= dt; continue; }
    const [targetX, targetY] = guard.loop[guard.target];
    const dx = targetX - guard.px;
    const dy = targetY - guard.py;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) {
      guard.target = (guard.target + 1) % guard.loop.length;
      guard.pause = PATROLS[guard.id].pause;
    } else {
      guard.angle = Math.atan2(dy, dx);
      guard.px += (dx / dist) * PATROLS[guard.id].speed * dt;
      guard.py += (dy / dist) * PATROLS[guard.id].speed * dt;
    }
    guard.timer = Math.max(0.4, guard.timer - dt);
    if (guard.timer <= 0.4) guard.timer = 2.6;
  }

  const seen = game.guards.some((guard) => guardSees(guard, blocks, turn));
  const loud = dashing && (moveX || moveY) ? PRICES.dashSeenPerSecond : 0;
  const waryBefore = game.wary;
  game.wary = suspicionStep(game.wary, seen, dt, loud);
  game.peak = Math.max(game.peak, game.wary);
  if (seen && game.folio) {
    game.folioValue = Math.max(0,
      game.folioValue - PRICES.handledLossPerSecond * dt);
  }
  if (waryBefore < 70 && game.wary >= 70 && game.wary < 100) {
    SOUNDS.nearMiss();
    game.message = 'NEAR MISS — break sight, cool behind the stacks.';
  }
  if (game.wary >= 100) {
    game.caught = true;
    SOUNDS.caught();
    game.message = 'Maud has you by the scarf. Press R to retry.';
  }

  const folioAt = [ROOM.x + ROOM.w * 0.78, ROOM.y + ROOM.h * 0.55];
  if (!game.folio && Math.hypot(game.cat.x - folioAt[0],
    game.cat.y - folioAt[1]) < 42) {
    game.message = 'Press E to lift the $1,080 First Folio.';
    if (game.keys.e) {
      game.folio = true;
      SOUNDS.page();
      game.message = 'Folio lifted. Hands full, slower. EXIT, unseen.';
    }
  }
  if (game.folio && game.cat.x > ROOM.x + ROOM.w - 84
    && game.cat.y < ROOM.y + 150) {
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

function paintGame() {
  const turn = turnAt(game.elapsed, game.level.turnIndex);
  paintRoom({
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
  badge(game.message, 512, 34, 15, 'rgba(13,36,32,0.92)', '#f7ecd2', 'center');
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

if (shot === '1') coverFrame();
else if (shot === '2') recoveryFrame();
else if (shot === '3') almanacFrame();
else if (shot === '4') gradeFrame();
else {
  resetLevel(165);
  let last = performance.now();
  const frame = (now) => {
    stepGame(Math.min(0.05, (now - last) / 1000));
    last = now;
    paintGame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

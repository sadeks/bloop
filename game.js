(function () {
'use strict';
var W = 390, H = 844, FONT = '"Fredoka", ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
var cv = document.getElementById('c'), ctx = cv.getContext('2d');
var scale = 1, ox = 0, oy = 0;

function resize() {
  var dpr = window.devicePixelRatio || 1, w = window.innerWidth, h = window.innerHeight;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  scale = Math.min(w / W, h / H) * dpr;
  ox = (cv.width - W * scale) / 2; oy = (cv.height - H * scale) / 2;
}
window.addEventListener('resize', resize); resize();

// ---------- storage ----------
function load(k, d) { try { var v = window.localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
function save(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }

var best = Number(load('bloop-best', 0)) || 0;
var streak = 1;
(function () {
  function day(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  var now = new Date(), prev = new Date(now.getTime()); prev.setDate(prev.getDate() - 1);
  var saved = {};
  try { saved = JSON.parse(load('bloop-streak', 'null')) || {}; } catch (e) {}
  if (saved.last === day(now)) streak = saved.n || 1;
  else streak = saved.last === day(prev) ? (saved.n || 0) + 1 : 1;
  save('bloop-streak', JSON.stringify({ last: day(now), n: streak }));
})();

// ---------- swimmers ----------
var IDS = ['jelly', 'squid', 'puffer', 'horse'];
var SW = {
  jelly:  { name: 'Jelly',    g: 1,    k: 1,    sub: 'Classic' },
  squid:  { name: 'Squid',    g: 0.85, k: 0.92, sub: 'Best 10' },
  puffer: { name: 'Puffer',   g: 1.15, k: 1.08, sub: 'Best 25' },
  horse:  { name: 'Seahorse', g: 1,    k: 1.04, sub: '3-day streak' }
};
function unlocked(id) {
  if (id === 'squid') return best >= 10;
  if (id === 'puffer') return best >= 25;
  if (id === 'horse') return streak >= 3;
  return true;
}
var pick = load('bloop-swimmer', 'jelly');
if (!SW[pick] || !unlocked(pick)) pick = 'jelly';

var P = function (d) { return new Path2D(d); };
var ART = {
  jellyTent: P('M20 48q-9 14 0 27t-2 23M45 50q9 15 0 29t2 27M70 48q9 14 0 27t2 23'),
  jellyBody: P('M0 45C0-13 90-13 90 45Q78 58 67 47Q56 59 45 47Q34 59 23 47Q12 58 0 45Z'),
  squidTent: P('M33 62q-6 16 0 30M45 64v36M57 62q6 16 0 30'),
  squidBody: P('M45 2C74 12 72 58 45 68C18 58 16 12 45 2Z'),
  squidFins: P('M22 34L6 50l18 4ZM68 34l16 16-18 4Z'),
  pufTail: P('M10 45L-6 30v30Z'),
  pufSpikes: P('M45 28l-4-12 8 0ZM70 36l10-8-2 12ZM20 36l-10-8 2 12Z'),
  pufMouth: P('M30 66q15 12 30 0'),
  horseBody: P('M36 28C36 8 62 6 66 24l14 4-14 8c-2 16-12 22-12 36 0 14 10 18 10 30-2 6-14 4-18-6-6-12-2-22 2-30-12-6-14-22-12-36Z'),
  horseBands: P('M40 50q10 4 16 0M40 62q10 4 14 0')
};
var EYES = { jelly: [[32, 31, 6], [58, 31, 6]], squid: [[35, 40, 5], [55, 40, 5]], puffer: [[58, 40, 5], [36, 40, 5]], horse: [[52, 24, 4.5]] };

function drawSwimmer(id, x, y, rot, dead, sc) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot * Math.PI / 180); ctx.scale(sc, sc);
  ctx.translate(-45, -45);
  ctx.lineCap = 'round';
  var f = function (p, c) { ctx.fillStyle = c; ctx.fill(p); };
  var s = function (p, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(p); };
  if (id === 'jelly') { s(ART.jellyTent, '#FF8FA3', 7); f(ART.jellyBody, '#FF8FA3'); }
  if (id === 'squid') { s(ART.squidTent, '#FF7A59', 6); f(ART.squidBody, '#FF7A59'); f(ART.squidFins, '#E0573A'); }
  if (id === 'puffer') { f(ART.pufTail, '#E8B93C'); ctx.fillStyle = '#FFD45C'; ctx.beginPath(); ctx.arc(45, 48, 38, 0, 7); ctx.fill(); f(ART.pufSpikes, '#E8B93C'); s(ART.pufMouth, '#E8B93C', 4); }
  if (id === 'horse') { f(ART.horseBody, '#2FB8A6'); s(ART.horseBands, '#1B8A7A', 3); }
  EYES[id].forEach(function (e) {
    if (dead) {
      ctx.strokeStyle = '#0B2A45'; ctx.lineWidth = 3.5; ctx.beginPath();
      ctx.moveTo(e[0] - 5, e[1] - 5); ctx.lineTo(e[0] + 5, e[1] + 5); ctx.moveTo(e[0] + 5, e[1] - 5); ctx.lineTo(e[0] - 5, e[1] + 5); ctx.stroke();
    } else {
      ctx.fillStyle = '#0B2A45'; ctx.beginPath(); ctx.arc(e[0], e[1], e[2], 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e[0] + 1.5, e[1] - 1.5, 1.8, 0, 7); ctx.fill();
    }
  });
  ctx.restore();
}

// ---------- game state ----------
var GAP = 210, SPEED = 150, GRAV = 1400, KICK = 430, CX = 136, GROUND = 778;
// difficulty: gap = GAP * level. Each block of 10 corals has its own level; the cycle repeats.
var LEVELS = [1, 0.8, 0.9, 0.7, 0.8, 0.6], BLOCK = 10, EASE = 3, spawned = 0;
function levelFor(n) {
  var b = Math.floor(n / BLOCK), cur = LEVELS[b % LEVELS.length];
  if (b === 0) return cur;
  var prev = LEVELS[(b - 1) % LEVELS.length], t = Math.min(1, ((n % BLOCK) + 1) / EASE);
  return prev + (cur - prev) * t;
}
function coralColor(pct) {
  var t = Math.max(0, Math.min(1, (1 - pct) / 0.4)), a = [95, 155, 34], b = [217, 98, 43];
  return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')';
}
var groundOff = 0, TILE = 400;
var g = null, diedAt = 0, justUnlocked = [], isNewBest = false;

function newCoral(x) {
  var pct = levelFor(spawned++), gap = Math.round(GAP * pct);
  return { x: x, top: 110 + Math.random() * (540 - gap), gap: gap, pct: pct, passed: false };
}
function fresh() {
  justUnlocked = []; isNewBest = false; spawned = 0;
  g = { mode: 'ready', y: 360, v: 0, score: 0, corals: [0, 1, 2].map(function (i) { return newCoral(470 + i * 240); }) };
}
fresh();

function step(dt) {
  var w = SW[pick], v = g.v + GRAV * w.g * dt, y = Math.max(0, g.y + v * dt);
  if (g.mode === 'over') { g.v = v; g.y = Math.min(y, 736); return; }
  if (g.mode !== 'playing') return;
  var far = Math.max.apply(null, g.corals.map(function (c) { return c.x; }));
  groundOff += SPEED * dt;
  var score = g.score;
  g.corals = g.corals.map(function (c) {
    var n = { x: c.x - SPEED * dt, top: c.top, gap: c.gap, pct: c.pct, passed: c.passed };
    if (!n.passed && n.x + 36 < CX) { n.passed = true; score += 1; }
    return n.x < -90 ? newCoral(far + 240 - SPEED * dt) : n;
  });
  var cy = y + 24;
  var hit = cy + 20 > GROUND || g.corals.some(function (c) {
    var dx = CX - (c.x + 36);
    var above = cy - Math.min(cy, c.top - 36), below = cy - Math.max(cy, c.top + c.gap + 36);
    return Math.hypot(dx, above) < 55 || Math.hypot(dx, below) < 55;
  });
  g.v = v; g.y = Math.min(y, 736); g.score = score;
  if (hit) {
    var before = IDS.filter(unlocked);
    isNewBest = score > best && score > 0;
    best = Math.max(best, score); save('bloop-best', String(best));
    justUnlocked = IDS.filter(function (id) { return unlocked(id) && before.indexOf(id) < 0; }).map(function (id) { return SW[id].name; });
    g.mode = 'over'; g.v = 0; diedAt = performance.now();
  }
}

// ---------- input ----------
var pickerRects = IDS.map(function (id, i) { return { id: id, x: 15 + i * 92, y: 656, w: 84, h: 64 }; });
var retryRect = { x: 64, y: 0, w: 262, h: 64 };
function inside(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function swim() {
  if (g.mode === 'over') return;
  g.mode = 'playing'; g.v = -KICK * SW[pick].k;
}
function tapAt(x, y) {
  if (g.mode !== 'playing') {
    for (var i = 0; i < pickerRects.length; i++) {
      if (inside(pickerRects[i], x, y)) { if (unlocked(pickerRects[i].id)) { pick = pickerRects[i].id; save('bloop-swimmer', pick); } return; }
    }
  }
  if (g.mode === 'over') {
    if (performance.now() - diedAt < 400) return;
    fresh();
  }
  swim();
}
cv.addEventListener('pointerdown', function (e) {
  e.preventDefault();
  var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  tapAt(((e.clientX - r.left) * dpr - ox) / scale, ((e.clientY - r.top) * dpr - oy) / scale);
});
window.addEventListener('keydown', function (e) {
  if (e.key !== ' ' && e.key !== 'Enter') return;
  e.preventDefault(); if (e.repeat) return;
  tapAt(-1, -1);
});
document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

// ---------- drawing ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(t, x, y, size, color, weight, align) {
  ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(t, x, y);
}
function column(x, top, bot, color) {
  // x = left edge; draws top column ending at `top` and bottom column from `bot`
  ctx.fillStyle = color;
  rr(x, -40, 72, top + 40, 36); ctx.fill();
  rr(x, bot, 72, 830 - bot, 36); ctx.fill();
  [[x, top - 93], [x + 72, top - 167]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 13, 0, 7); ctx.fill(); });
  [[x, bot + 93], [x + 72, bot + 167]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 13, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#3FA7C9';
  ctx.beginPath(); ctx.arc(x + 24, top - 51, 7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 24, bot + 51, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#376411';
  ctx.beginPath(); ctx.arc(x + 50, top - 114, 4.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 50, bot + 114, 4.5, 0, 7); ctx.fill();
}
var BG = ['#15608F', '#124F7C', '#0F3E69', '#0C2F55', '#0A2444'];
var bgNow = [21, 96, 143], bgTarget = bgNow;
function hexRGB(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

function seabedTile() {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  var branch = function (x, c, w, d) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, 784); ctx.lineTo(x, 784 - d); ctx.moveTo(x, 784 - d * 0.5); ctx.lineTo(x - 14, 784 - d * 0.5 - 16); ctx.moveTo(x, 784 - d * 0.7); ctx.lineTo(x + 14, 784 - d * 0.7 - 16); ctx.stroke(); };
  branch(40, '#7FD1FF', 9, 48); branch(300, '#7FD1FF', 9, 54); branch(120, '#FFD45C', 7, 36); branch(76, '#6BD49A', 8, 36);
  var dome = function (cx, r, c, c2) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, 784, r, Math.PI, 0); ctx.fill(); ctx.strokeStyle = c2; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, 780, r * 0.66, Math.PI, 0); ctx.stroke(); };
  dome(200, 30, '#2FB8A6', '#1B8A7A'); dome(366, 26, '#E8B93C', '#B88A1E'); dome(254, 18, '#4FA3E0', '#2F78B8');
  ctx.fillStyle = '#F2D58A'; ctx.beginPath(); ctx.moveTo(0, 778); ctx.quadraticCurveTo(50, 762, 100, 778); ctx.quadraticCurveTo(150, 794, 200, 778); ctx.quadraticCurveTo(250, 762, 300, 778); ctx.quadraticCurveTo(350, 794, 400, 778); ctx.lineTo(401, 844); ctx.lineTo(0, 844); ctx.fill();
  ctx.fillStyle = '#D9B765';
  [[44, 808, 5], [150, 822, 4], [262, 804, 6], [346, 826, 4]].forEach(function (d) { ctx.beginPath(); ctx.arc(d[0], d[1], d[2], 0, 7); ctx.fill(); });
}

function scrolled(speedMul, fn) {
  var o = (groundOff * speedMul) % TILE;
  for (var k = 0; k < 2; k++) { ctx.save(); ctx.translate(-o + k * TILE, 0); fn(); ctx.restore(); }
}
function farWave() {
  ctx.fillStyle = '#0E4368'; ctx.beginPath(); ctx.moveTo(0, 730); ctx.quadraticCurveTo(100, 690, 200, 730); ctx.quadraticCurveTo(300, 770, 400, 730); ctx.lineTo(401, 844); ctx.lineTo(0, 844); ctx.fill();
}
function draw() {
  var d = Math.min(4, Math.floor(g.score / 10)); bgTarget = hexRGB(BG[d]);
  for (var i = 0; i < 3; i++) bgNow[i] += (bgTarget[i] - bgNow[i]) * 0.03;
  var bg = 'rgb(' + bgNow.map(Math.round).join(',') + ')';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  [[52, 560, 9], [70, 528, 5], [330, 180, 11], [200, 690, 7]].forEach(function (b) { ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, 7); ctx.fill(); });
  scrolled(0.4, farWave);

  g.corals.forEach(function (c) { column(c.x, c.top, c.top + c.gap, coralColor(c.pct)); });
  scrolled(1, seabedTile);

  var tilt = g.mode === 'over' ? 110 : Math.max(-18, Math.min(30, g.v / 18));
  drawSwimmer(pick, 100 + 36, g.y + 24, tilt, g.mode === 'over', 0.8);

  text(String(g.score), W / 2, 130, 80, '#fff');
  text('Best ' + Math.max(best, g.score), W / 2, 164, 22, '#fff', 500);

  if (g.mode === 'ready') {
    text('Tap to swim', W / 2, 553, 30, '#fff');
    text('Day ' + streak + ' streak' + (streak < 3 ? ' \u00b7 Day 3 unlocks Seahorse' : ''), W / 2, 606, 19, '#fff', 500);
  }
  if (g.mode === 'over') overCard();
  if (g.mode !== 'playing') picker();
  ctx.restore();
}

function overCard() {
  var rows = [], s = g.score;
  var medal = s >= 50 ? ['Gold', '#FFD45C'] : s >= 25 ? ['Silver', '#D5DEE6'] : s >= 10 ? ['Bronze', '#E8A670'] : null;
  var h = 28 + 48 + 16 + 30 + 16 + 64 + 28;
  if (isNewBest) h += 40 + 16;
  if (justUnlocked.length) h += 40 + 16;
  if (medal) h += 40 + 16;
  var x = 36, y = 220, w = 318;
  ctx.fillStyle = '#FFF6DC'; rr(x, y, w, h, 32); ctx.fill();
  var cy = y + 28;
  text('Game over', W / 2, cy + 38, 44, '#0B2A45'); cy += 48 + 16;
  var chip = function (label, bg, fg) {
    ctx.font = '700 20px ' + FONT; var tw = ctx.measureText(label).width + 36;
    ctx.fillStyle = bg; rr(W / 2 - tw / 2, cy, tw, 40, 20); ctx.fill();
    text(label, W / 2, cy + 27, 20, fg); cy += 40 + 16;
  };
  if (isNewBest) chip('New best!', '#0B2A45', '#FFD45C');
  text('Score ' + s + ' \u00b7 Best ' + best, W / 2, cy + 24, 24, '#0B2A45', 500); cy += 30 + 16;
  if (justUnlocked.length) chip('Unlocked: ' + justUnlocked.join(', ') + '!', '#2FB8A6', '#0B2A45');
  if (medal) chip(medal[0] + ' medal', medal[1], '#0B2A45');
  retryRect.y = cy; retryRect.x = x + 28; retryRect.w = w - 56;
  ctx.fillStyle = '#FFD45C'; rr(retryRect.x, cy, retryRect.w, 64, 32); ctx.fill();
  text('Try again', W / 2, cy + 42, 26, '#0B2A45');
}
function picker() {
  pickerRects.forEach(function (r) {
    var open = unlocked(r.id), on = pick === r.id, w = SW[r.id];
    ctx.fillStyle = on ? '#FFD45C' : open ? '#0B2A45' : '#0A2444'; rr(r.x, r.y, r.w, r.h, 20); ctx.fill();
    var fg = on ? '#0B2A45' : open ? '#fff' : '#A9BFD6';
    text(w.name, r.x + r.w / 2, r.y + 28, 18, fg);
    text(open ? (on ? 'Selected' : r.id === 'jelly' ? 'Classic' : 'Unlocked') : w.sub, r.x + r.w / 2, r.y + 48, 13, fg, 500);
  });
}

// ---------- loop ----------
var last = performance.now(), bank = 0;
function frame(now) {
  bank += Math.min((now - last) / 1000, 0.1); last = now;
  while (bank >= 1 / 120) { step(1 / 120); bank -= 1 / 120; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__bloop = { ground: function () { return groundOff; }, level: levelFor, state: function () { return { mode: g.mode, score: g.score, y: g.y, corals: g.corals, best: best }; }, tap: function () { tapAt(-1, -1); } };
})();

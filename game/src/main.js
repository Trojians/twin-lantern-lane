// Twin Lantern Lane — a spot-the-difference game in six painted scenes.
// Click (or aim with the arrow keys and press Enter) where the twin picture
// differs from the original. Combos reward quick finds; wrong clicks cost
// points and five seconds; three hints per scene pulse around a difference.
import { SCENES, SCENE_W, SCENE_H, drawScene } from './scenes.js';
import { sfx } from './audio.js';

const W = 1280, H = 800;
const PANEL_Y = 128;
const PANELS = [{ x: 28, y: PANEL_Y }, { x: 672, y: PANEL_Y }];
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const store = {
  load() { try { return JSON.parse(localStorage.getItem('twin-lantern-lane') || '{}'); } catch { return {}; } },
  save(v) { try { localStorage.setItem('twin-lantern-lane', JSON.stringify(v)); } catch { /* offline play still works */ } },
};
const progress = store.load(); // { [sceneId]: { stars, best } }

const G = {
  mode: 'menu',           // menu | play | pause | win
  level: 0,
  found: new Set(),
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  elapsed: 0,
  levelScore: 0,
  combo: 0,
  lastFindAt: -99,
  cross: { x: SCENE_W / 2, y: SCENE_H / 2 },
  crossSide: 1,
  showCross: false,
  toast: null,            // { text, at, kind }
  wrongMarks: [],
  hintPulse: null,        // { diff, at }
  particles: [],
  buttons: [],
  winInfo: null,
  shake: 0,
  startedAt: 0,
};
let clock = 0;
let lastTs = performance.now();

const scene = () => SCENES[G.level];
const remaining = () => scene().diffs.length - G.found.size;
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function announce(text) { if (statusEl) statusEl.textContent = text; }
function toast(text, kind = 'info') {
  G.toast = { text, at: clock, kind };
  announce(text);
}

function startLevel(i) {
  G.level = i;
  G.mode = 'play';
  G.found = new Set();
  G.mistakes = 0;
  G.hintsLeft = 3;
  G.hintsUsed = 0;
  G.elapsed = 0;
  G.levelScore = 0;
  G.combo = 0;
  G.lastFindAt = -99;
  G.wrongMarks = [];
  G.hintPulse = null;
  G.particles = [];
  G.winInfo = null;
  G.cross = { x: SCENE_W / 2, y: SCENE_H / 2 };
  toast(`${scene().name} — find ${scene().diffs.length} differences!`);
}

function burst(x, y, side) {
  const px = PANELS[side].x + x, py = PANELS[side].y + y;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, sp = 60 + (i % 5) * 34;
    G.particles.push({
      x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      at: clock, life: 0.75, col: ['#ffd94d', '#f6a83c', '#fff3c8', '#2ec4b6'][i % 4],
    });
  }
}

function checkSpot(x, y, side) {
  if (G.mode !== 'play') return;
  const diff = scene().diffs.find((d) =>
    !G.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
  if (diff) {
    G.found.add(diff.id);
    G.combo = clock - G.lastFindAt <= 12 ? G.combo + 1 : 1;
    G.lastFindAt = clock;
    const pts = 100 * Math.min(G.combo, 5);
    G.levelScore += pts;
    sfx.found(G.combo);
    burst(diff.x, diff.y, 0); burst(diff.x, diff.y, 1);
    if (G.hintPulse && G.hintPulse.diff.id === diff.id) G.hintPulse = null;
    toast(`Found! ${diff.label}  (+${pts}${G.combo > 1 ? `, combo x${Math.min(G.combo, 5)}` : ''})`, 'found');
    if (remaining() === 0) finishLevel();
  } else {
    const already = scene().diffs.some((d) =>
      G.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
    if (already) { toast('Already found that one.'); return; }
    G.mistakes += 1;
    G.combo = 0;
    G.elapsed += 5;
    G.levelScore = Math.max(0, G.levelScore - 50);
    G.shake = clock;
    G.wrongMarks.push({ x, y, side, at: clock });
    sfx.wrong();
    toast('Not there — minus 50 points and 5 seconds.', 'wrong');
  }
}

function useHint() {
  if (G.mode !== 'play') return;
  if (G.hintsLeft <= 0) { toast('No hints left in this scene.'); return; }
  const left = scene().diffs.filter((d) => !G.found.has(d.id));
  if (!left.length) return;
  const diff = left[Math.floor(Math.random() * left.length)];
  G.hintsLeft -= 1;
  G.hintsUsed += 1;
  G.levelScore = Math.max(0, G.levelScore - 150);
  G.hintPulse = { diff, at: clock };
  sfx.hint();
  toast(`Hint: look ${diff.y < 200 ? 'near the top' : diff.y > 420 ? 'near the bottom' : 'in the middle'}${diff.x < 200 ? ', on the left' : diff.x > 400 ? ', on the right' : ''}. (-150)`);
}

function finishLevel() {
  const par = scene().par;
  const timeBonus = Math.max(0, Math.round(par - G.elapsed)) * 10;
  G.levelScore += timeBonus;
  const stars = G.elapsed <= par * 1.2 && G.mistakes <= 3 ? 3
    : G.elapsed <= par * 2.1 && G.mistakes <= 8 ? 2 : 1;
  G.winInfo = { timeBonus, stars, time: G.elapsed, mistakes: G.mistakes, score: G.levelScore };
  const prev = progress[scene().id] || { stars: 0, best: 0 };
  progress[scene().id] = {
    stars: Math.max(prev.stars, stars),
    best: Math.max(prev.best, G.levelScore),
  };
  store.save(progress);
  G.mode = 'win';
  sfx.win();
  toast(`Scene complete in ${fmtTime(G.elapsed)} — ${stars} star${stars > 1 ? 's' : ''}!`, 'found');
}

// ------------------------------------------------------------------ input
function toScene(px, py) {
  for (let side = 0; side < 2; side++) {
    const p = PANELS[side];
    if (px >= p.x && px < p.x + SCENE_W && py >= p.y && py < p.y + SCENE_H) {
      return { x: px - p.x, y: py - p.y, side };
    }
  }
  return null;
}

function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}

canvas.addEventListener('pointermove', (ev) => {
  const { x, y } = canvasPos(ev);
  const s = toScene(x, y);
  if (s) { G.cross = { x: s.x, y: s.y }; G.crossSide = s.side; G.showCross = true; }
});
canvas.addEventListener('pointerdown', (ev) => {
  sfx.unlock();
  const { x, y } = canvasPos(ev);
  const btn = [...G.buttons].reverse().find((b) =>
    !b.disabled && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  if (btn) { sfx.click(); btn.action(); return; }
  const s = toScene(x, y);
  if (s && G.mode === 'play') {
    G.cross = { x: s.x, y: s.y }; G.crossSide = s.side; G.showCross = true;
    checkSpot(s.x, s.y, s.side);
  }
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) ev.preventDefault();
  sfx.unlock();
  if (G.mode === 'menu') {
    if (k >= '1' && k <= '6') startLevel(Number(k) - 1);
    else if (k === 'Enter' || k === ' ') startLevel(G.level);
    else if (k === 'm' || k === 'M') sfx.toggleMute();
    return;
  }
  if (k === 'm' || k === 'M') { toast(sfx.toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (k === 'Escape') {
    if (G.mode === 'pause') G.mode = 'play';
    else G.mode = 'menu';
    return;
  }
  if (G.mode === 'win') {
    if (k === 'Enter' || k === ' ') startLevel((G.level + 1) % SCENES.length);
    else if (k === 'r' || k === 'R') startLevel(G.level);
    return;
  }
  if (k === 'p' || k === 'P') { G.mode = G.mode === 'pause' ? 'play' : 'pause'; return; }
  if (G.mode !== 'play') return;
  const step = ev.shiftKey ? 4 : 16;
  G.showCross = true;
  if (k === 'ArrowLeft' || k === 'a') G.cross.x = Math.max(6, G.cross.x - step);
  else if (k === 'ArrowRight' || k === 'd') G.cross.x = Math.min(SCENE_W - 6, G.cross.x + step);
  else if (k === 'ArrowUp' || k === 'w') G.cross.y = Math.max(6, G.cross.y - step);
  else if (k === 'ArrowDown' || k === 's') G.cross.y = Math.min(SCENE_H - 6, G.cross.y + step);
  else if (k === 'Tab') { ev.preventDefault(); G.crossSide = 1 - G.crossSide; }
  else if (k === 'Enter' || k === ' ') checkSpot(G.cross.x, G.cross.y, G.crossSide);
  else if (k === 'h' || k === 'H') useHint();
  else if (k === 'r' || k === 'R') startLevel(G.level);
  else if (k >= '1' && k <= '6') startLevel(Number(k) - 1);
});

// ---------------------------------------------------------------- drawing
function rr(x, y, w, h, r, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function text(txt, x, y, size, col, align = 'center', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillText(txt, x, y);
}
function button(x, y, w, h, label, action, opts = {}) {
  const { fill = '#3a2c55', ink = '#f6ead2', size = 17, disabled = false } = opts;
  rr(x, y, w, h, 12, disabled ? '#2c2444' : fill);
  ctx.strokeStyle = disabled ? 'rgba(246,234,210,0.18)' : 'rgba(246,201,83,0.55)';
  ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, size, disabled ? 'rgba(246,234,210,0.4)' : ink, 'center', 700, 'system-ui, sans-serif');
  G.buttons.push({ x, y, w, h, action, disabled });
}

function drawBackground() {
  const gr = ctx.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#1b1636'); gr.addColorStop(0.6, '#241c44'); gr.addColorStop(1, '#17122e');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // faint lantern dots
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % W, y = (i * 97) % H;
    ctx.fillStyle = `rgba(246,201,83,${0.05 + (i % 4) * 0.02})`;
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
  }
}

function drawHeader() {
  text('Twin Lantern Lane', 30, 34, 31, '#ffe9a8', 'left');
  text('spot the difference', 32, 66, 16, '#c9b8e8', 'left', 400, 'system-ui, sans-serif');
  if (G.mode !== 'menu') {
    text(`${G.level + 1}. ${scene().name}`, 330, 34, 24, '#f6ead2', 'left');
    text(scene().sub, 332, 64, 15, '#b8a8d8', 'left', 400, 'system-ui, sans-serif');
    // remaining counter, centre stage
    const left = remaining();
    rr(566, 14, 148, 76, 16, '#2e2150');
    ctx.strokeStyle = 'rgba(246,201,83,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(566, 14, 148, 76, 16); ctx.stroke();
    text(String(left), 640, 42, 42, left === 0 ? '#7ae8b0' : '#ffd94d');
    text(left === 1 ? 'difference left' : 'differences left', 640, 74, 14, '#c9b8e8', 'center', 600, 'system-ui, sans-serif');
    // found dots
    const total = scene().diffs.length;
    for (let i = 0; i < total; i++) {
      const x = 640 + (i - (total - 1) / 2) * 17;
      ctx.fillStyle = i < G.found.size ? '#7ae8b0' : 'rgba(246,234,210,0.25)';
      ctx.beginPath(); ctx.arc(x, 104, 5.5, 0, 7); ctx.fill();
    }
    text(`Time ${fmtTime(G.elapsed)}`, 742, 34, 21, '#f6ead2', 'left', 700, 'system-ui, sans-serif');
    text(`par ${fmtTime(scene().par)}`, 744, 62, 14, '#b8a8d8', 'left', 400, 'system-ui, sans-serif');
    text(`Score ${G.levelScore}`, 872, 34, 21, '#f6ead2', 'left', 700, 'system-ui, sans-serif');
    if (G.combo > 1) text(`combo x${Math.min(G.combo, 5)}`, 874, 62, 15, '#ffd94d', 'left', 700, 'system-ui, sans-serif');
    else text(`mistakes ${G.mistakes}`, 874, 62, 14, '#b8a8d8', 'left', 400, 'system-ui, sans-serif');
    button(1010, 18, 118, 40, `Hint (${G.hintsLeft})`, useHint, { fill: '#6e4a1e', disabled: G.hintsLeft <= 0 || G.mode !== 'play' });
    button(1138, 18, 112, 40, G.mode === 'pause' ? 'Resume' : 'Pause',
      () => { G.mode = G.mode === 'pause' ? 'play' : 'pause'; }, { disabled: G.mode === 'win' });
    button(1010, 66, 118, 34, sfx.muted ? 'Sound: off' : 'Sound: on',
      () => sfx.toggleMute(), { size: 15 });
    button(1138, 66, 112, 34, 'Scenes', () => { G.mode = 'menu'; }, { size: 15 });
  }
}

function drawPanel(side, t) {
  const p = PANELS[side];
  const shakeX = clock - G.shake < 0.32 ? Math.sin((clock - G.shake) * 60) * 4 * (1 - (clock - G.shake) / 0.32) : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  // frame
  rr(p.x - 7, p.y - 7, SCENE_W + 14, SCENE_H + 14, 18, '#4a3428');
  rr(p.x - 3, p.y - 3, SCENE_W + 6, SCENE_H + 6, 14, '#c9975a');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(p.x, p.y, SCENE_W, SCENE_H, 10); ctx.clip();
  ctx.translate(p.x, p.y);
  drawScene(ctx, scene(), side === 1, t);
  ctx.restore();
  // found markers on both copies
  for (const d of scene().diffs) {
    if (!G.found.has(d.id)) continue;
    const x = p.x + d.x, y = p.y + d.y;
    const pulse = 1 + Math.sin(t * 3.2) * 0.05;
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(x, y, 30 * pulse, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,217,77,0.35)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(x, y, 30 * pulse, 0, 7); ctx.stroke();
    ctx.fillStyle = '#2e9e62'; ctx.beginPath(); ctx.arc(x + 24, y - 24, 12, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 18, y - 24); ctx.lineTo(x + 22.5, y - 19.5); ctx.lineTo(x + 30, y - 29); ctx.stroke();
  }
  // hint pulse
  if (G.hintPulse && G.mode === 'play') {
    const age = clock - G.hintPulse.at;
    if (age < 3.2) {
      const d = G.hintPulse.diff;
      for (let i = 0; i < 3; i++) {
        const ph = ((age * 0.9 + i / 3) % 1);
        ctx.strokeStyle = `rgba(126,232,250,${0.85 * (1 - ph)})`;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(p.x + d.x, p.y + d.y, 16 + ph * 52, 0, 7); ctx.stroke();
      }
    } else G.hintPulse = null;
  }
  // wrong marks
  for (const m of G.wrongMarks) {
    if (m.side !== side) continue;
    const age = clock - m.at;
    if (age > 0.9) continue;
    const a = 1 - age / 0.9, x = p.x + m.x, y = p.y + m.y, r = 15;
    ctx.strokeStyle = `rgba(255,92,92,${a})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
    ctx.stroke();
  }
  // crosshair + mirrored ghost
  if (G.showCross && (G.mode === 'play')) {
    const x = p.x + G.cross.x, y = p.y + G.cross.y;
    const active = side === G.crossSide;
    ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = active ? 2.6 : 2;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 26, y); ctx.lineTo(x - 9, y); ctx.moveTo(x + 9, y); ctx.lineTo(x + 26, y);
    ctx.moveTo(x, y - 26); ctx.lineTo(x, y - 9); ctx.moveTo(x, y + 9); ctx.lineTo(x, y + 26);
    ctx.stroke();
    ctx.fillStyle = active ? '#ffd94d' : 'rgba(255,217,77,0.6)';
    ctx.beginPath(); ctx.arc(x, y, 2.8, 0, 7); ctx.fill();
  }
  // panel tag
  const tag = side === 0 ? 'ORIGINAL' : 'THE TWIN';
  rr(p.x + 14, p.y + 12, 118, 28, 14, 'rgba(20,14,40,0.72)');
  text(tag, p.x + 73, p.y + 27, 14, '#ffe9a8', 'center', 700, 'system-ui, sans-serif');
  ctx.restore();
}

function drawFooter() {
  if (G.toast && clock - G.toast.at < 4.2) {
    const col = G.toast.kind === 'found' ? '#7ae8b0' : G.toast.kind === 'wrong' ? '#ff9a9a' : '#f6ead2';
    text(G.toast.text, W / 2, 752, 20, col, 'center', 700, 'system-ui, sans-serif');
  } else if (G.mode === 'play') {
    text('Click a difference on either picture — or aim with arrow keys / WASD and press Enter.  H hint · P pause · R restart · 1–6 scenes',
      W / 2, 752, 16, '#a894cc', 'center', 400, 'system-ui, sans-serif');
  }
  // level dots
  SCENES.forEach((s, i) => {
    const x = W / 2 + (i - 2.5) * 44, y = 782;
    ctx.fillStyle = i === G.level && G.mode !== 'menu' ? '#ffd94d' : 'rgba(246,234,210,0.3)';
    ctx.beginPath(); ctx.arc(x, y, i === G.level ? 7 : 5, 0, 7); ctx.fill();
    G.buttons.push({ x: x - 18, y: y - 14, w: 36, h: 28, action: () => startLevel(i), disabled: false });
  });
}

function drawParticles(dt) {
  G.particles = G.particles.filter((p) => clock - p.at < p.life);
  for (const p of G.particles) {
    const age = clock - p.at;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    ctx.globalAlpha = 1 - age / p.life;
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function starShape(x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.46 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

function drawMenu(t) {
  text('Twin Lantern Lane', W / 2, 74, 58, '#ffe9a8');
  text('Six painted scenes, each with a twin that is not quite identical. Find every difference.',
    W / 2, 118, 19, '#c9b8e8', 'center', 400, 'system-ui, sans-serif');
  const cw = 386, ch = 238, gap = 26;
  const x0 = (W - cw * 3 - gap * 2) / 2, y0 = 152;
  SCENES.forEach((s, i) => {
    const x = x0 + (i % 3) * (cw + gap), y = y0 + Math.floor(i / 3) * (ch + gap);
    rr(x, y, cw, ch, 18, '#2a2050');
    ctx.strokeStyle = 'rgba(246,201,83,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 18); ctx.stroke();
    // live miniature of the scene
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x + 12, y + 12, cw - 24, 148, 12); ctx.clip();
    ctx.translate(x + 12, y + 12);
    ctx.scale((cw - 24) / SCENE_W, 148 / SCENE_H);
    drawScene(ctx, s, false, t);
    ctx.restore();
    text(`${i + 1}. ${s.name}`, x + 18, y + 186, 23, '#f6ead2', 'left');
    const prog = progress[s.id];
    for (let k = 0; k < 3; k++) {
      starShape(x + cw - 96 + k * 32, y + 186, 13, prog && prog.stars > k ? '#ffd94d' : 'rgba(246,234,210,0.22)');
    }
    text(`${s.diffs.length} differences · par ${fmtTime(s.par)}${prog ? ` · best ${prog.best}` : ''}`,
      x + 18, y + 216, 15.5, '#b8a8d8', 'left', 400, 'system-ui, sans-serif');
    G.buttons.push({ x, y, w: cw, h: ch, action: () => startLevel(i), disabled: false });
  });
  text('Click a scene, or press 1–6.  In a scene: click the difference, or aim with arrow keys and press Enter.  H = hint, P = pause, M = sound.',
    W / 2, 742, 16.5, '#a894cc', 'center', 400, 'system-ui, sans-serif');
  const totalStars = SCENES.reduce((n, s) => n + ((progress[s.id] || {}).stars || 0), 0);
  if (totalStars > 0) text(`You have earned ${totalStars} of 18 stars.`, W / 2, 772, 16, '#ffd94d', 'center', 600, 'system-ui, sans-serif');
}

function drawWin() {
  ctx.fillStyle = 'rgba(16,11,34,0.62)'; ctx.fillRect(0, 0, W, H);
  const w = 560, h = 470, x = (W - w) / 2, y = 150;
  rr(x, y, w, h, 24, '#2a2050');
  ctx.strokeStyle = 'rgba(246,201,83,0.7)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 24); ctx.stroke();
  text('Scene complete!', W / 2, y + 52, 40, '#ffe9a8');
  text(scene().name, W / 2, y + 94, 20, '#c9b8e8', 'center', 400, 'system-ui, sans-serif');
  for (let k = 0; k < 3; k++) {
    const sx = W / 2 + (k - 1) * 74, sy = y + 148;
    const pop = 1 + Math.max(0, 0.35 - Math.abs(clock - G.lastFindAt - 0.25 * k)) * 0.9;
    starShape(sx, sy, 30 * (k < G.winInfo.stars ? pop : 1),
      k < G.winInfo.stars ? '#ffd94d' : 'rgba(246,234,210,0.2)');
  }
  const rows = [
    ['Time', `${fmtTime(G.winInfo.time)}  (par ${fmtTime(scene().par)})`],
    ['Mistakes', String(G.winInfo.mistakes)],
    ['Hints used', String(G.hintsUsed)],
    ['Time bonus', `+${G.winInfo.timeBonus}`],
    ['Score', String(G.winInfo.score)],
  ];
  rows.forEach(([k, v], i) => {
    text(k, x + 110, y + 212 + i * 34, 19, '#b8a8d8', 'left', 400, 'system-ui, sans-serif');
    text(v, x + w - 110, y + 212 + i * 34, 19, '#f6ead2', 'right', 700, 'system-ui, sans-serif');
  });
  const last = G.level === SCENES.length - 1;
  button(x + 52, y + h - 76, 200, 50, last ? 'Back to lane 1' : 'Next scene ▸',
    () => startLevel((G.level + 1) % SCENES.length), { fill: '#2e7a4e', size: 19 });
  button(x + 272, y + h - 76, 110, 50, 'Replay', () => startLevel(G.level), { size: 18 });
  button(x + 398, y + h - 76, 110, 50, 'Scenes', () => { G.mode = 'menu'; }, { size: 18 });
}

function drawPause() {
  ctx.fillStyle = 'rgba(16,11,34,0.66)'; ctx.fillRect(0, 0, W, H);
  text('Paused', W / 2, 330, 54, '#ffe9a8');
  text('The lanterns wait for you.', W / 2, 382, 19, '#c9b8e8', 'center', 400, 'system-ui, sans-serif');
  button(W / 2 - 110, 424, 220, 52, 'Resume', () => { G.mode = 'play'; }, { fill: '#2e7a4e', size: 20 });
  button(W / 2 - 110, 490, 220, 48, 'All scenes', () => { G.mode = 'menu'; }, { size: 18 });
}

// ------------------------------------------------------------- shot staging
function stageShot(name) {
  const stage = (level, foundIds, elapsed, score, combo, toastText, cross) => {
    startLevel(level);
    for (const id of foundIds) G.found.add(id);
    G.elapsed = elapsed; G.levelScore = score; G.combo = combo;
    G.lastFindAt = clock;
    if (cross) { G.cross = cross; G.crossSide = 1; G.showCross = true; }
    if (toastText) toast(toastText, 'found');
  };
  if (name === 'play') {
    stage(0, ['moon', 'lantern', 'catbell'], 34, 600, 3,
      'Found! The cat lost its bell  (+300, combo x3)', { x: 196, y: 352 });
  } else if (name === 'harbor') {
    stage(1, ['sunrays', 'sail', 'crate', 'buoy'], 52, 1000, 4,
      'Found! The buoy changed colour  (+400, combo x4)', { x: 512, y: 330 });
    G.hintsLeft = 2; G.hintsUsed = 1;
    G.hintPulse = { diff: scene().diffs.find((d) => d.id === 'gull'), at: clock - 0.4 };
  } else if (name === 'bookshop') {
    stage(2, ['clock', 'lamp', 'steam'], 61, 600, 3,
      'Found! The tea stopped steaming  (+300, combo x3)', { x: 470, y: 244 });
  } else if (name === 'win') {
    stage(5, SCENES[5].diffs.map((d) => d.id), 88, 2400, 5, null, null);
    G.mistakes = 1; G.hintsUsed = 0;
    finishLevel();
    G.lastFindAt = clock - 1.2;
  }
  setTimeout(() => { window.__shotReady = true; }, 650);
}

// ------------------------------------------------------------------- loop
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  clock += dt;
  if (G.mode === 'play' && !shot) G.elapsed += dt;
  else if (G.mode === 'play' && shot) G.elapsed += dt * 0; // staged shots keep their clock
  G.buttons = [];
  drawBackground();
  if (G.mode === 'menu') {
    drawMenu(clock);
  } else {
    drawHeader();
    drawPanel(0, clock);
    drawPanel(1, clock);
    drawParticles(dt);
    drawFooter();
    if (G.mode === 'win') drawWin();
    if (G.mode === 'pause') drawPause();
  }
  requestAnimationFrame(frame);
}

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

if (shot) stageShot(shot);
else announce('Twin Lantern Lane. Choose a scene to begin.');
requestAnimationFrame(frame);

// Hook for automated play-testing (not used by the game itself).
window.__game = {
  get mode() { return G.mode; },
  get level() { return G.level; },
  get found() { return G.found.size; },
  get remaining() { return remaining(); },
  get score() { return G.levelScore; },
  get mistakes() { return G.mistakes; },
  get hintsLeft() { return G.hintsLeft; },
  diffs: () => scene().diffs.map((d) => ({
    id: d.id, found: G.found.has(d.id),
    left: { x: PANELS[0].x + d.x, y: PANELS[0].y + d.y },
    right: { x: PANELS[1].x + d.x, y: PANELS[1].y + d.y },
  })),
  startLevel,
};

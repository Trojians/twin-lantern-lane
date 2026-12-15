// Twin Lantern Lane — six hand-painted scenes, drawn entirely in code.
// Each scene is drawn twice per frame: once as the original, once with its
// differences applied. `alt(id)` is true only on the altered copy, and every
// difference is declared once in the scene's `diffs` list with the spot a
// player must click. Seeded randomness keeps both copies identical apart
// from the declared differences; the same clock drives both, so lanterns
// flicker and waves roll in perfect sync.

export const SCENE_W = 580;
export const SCENE_H = 600;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Small drawing vocabulary shared by every scene.
function makeG(c) {
  const g = {
    c,
    R(x, y, w, h, col, r = 0) {
      c.fillStyle = col; c.beginPath();
      if (r > 0) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
      c.fill();
    },
    C(x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); },
    E(x, y, rx, ry, col, rot = 0) {
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill();
    },
    L(x1, y1, x2, y2, col, w = 2) {
      c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    },
    P(pts, col) {
      c.fillStyle = col; c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath(); c.fill();
    },
    T(txt, x, y, size, col, align = 'center', weight = 700, font = 'Georgia, serif') {
      c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle';
      c.font = `${weight} ${size}px ${font}`; c.fillText(txt, x, y);
    },
    grad(x, y, w, h, stops) {
      const gr = c.createLinearGradient(x, y, x, y + h);
      for (const [o, col] of stops) gr.addColorStop(o, col);
      c.fillStyle = gr; c.fillRect(x, y, w, h);
    },
    ring(x, y, r, col, w = 3) {
      c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    },
    star(x, y, r, col, rot = -Math.PI / 2) {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 ? r * 0.45 : r;
        const a = rot + (i * Math.PI) / 5;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.closePath(); c.fill();
    },
    glow(x, y, r, col) {
      const gr = c.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    },
  };
  return g;
}

function stars(g, seed, n, ymax, col = 'rgba(255,246,214,') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * SCENE_W, y = r() * ymax, s = 0.8 + r() * 1.7, tw = 0.45 + r() * 0.55;
    g.C(x, y, s, `${col}${tw})`);
  }
}

function cloud(g, x, y, s, col) {
  g.E(x, y, 46 * s, 17 * s, col); g.E(x - 30 * s, y + 5 * s, 32 * s, 13 * s, col);
  g.E(x + 32 * s, y + 5 * s, 34 * s, 14 * s, col); g.E(x + 2 * s, y - 11 * s, 30 * s, 15 * s, col);
}

function cat(g, x, y, s, col, opts = {}) {
  // Sitting cat, side-on. opts: bell, tailUp, eyesClosed, spot
  const { bell = false, tailUp = true, eyesClosed = false } = opts;
  g.E(x, y, 26 * s, 20 * s, col);                       // body
  g.C(x + 20 * s, y - 20 * s, 15 * s, col);             // head
  g.P([[x + 9 * s, y - 30 * s], [x + 13 * s, y - 45 * s], [x + 20 * s, y - 32 * s]], col);
  g.P([[x + 24 * s, y - 33 * s], [x + 33 * s, y - 44 * s], [x + 34 * s, y - 28 * s]], col);
  g.c.strokeStyle = col; g.c.lineWidth = 7 * s; g.c.lineCap = 'round';
  g.c.beginPath(); g.c.moveTo(x - 22 * s, y + 8 * s);
  if (tailUp) g.c.quadraticCurveTo(x - 42 * s, y - 6 * s, x - 36 * s, y - 34 * s);
  else g.c.quadraticCurveTo(x - 44 * s, y + 16 * s, x - 18 * s, y + 18 * s);
  g.c.stroke();
  g.E(x + 16 * s, y + 16 * s, 14 * s, 6 * s, col);      // paws
  if (eyesClosed) g.L(x + 24 * s, y - 21 * s, x + 31 * s, y - 21 * s, '#2b2135', 2 * s);
  else g.C(x + 28 * s, y - 21 * s, 2.4 * s, '#2b2135');
  g.P([[x + 33 * s, y - 16 * s], [x + 37 * s, y - 14 * s], [x + 33 * s, y - 12 * s]], '#e88ca0');
  if (bell) { g.L(x + 12 * s, y - 10 * s, x + 26 * s, y - 6 * s, '#c73e54', 4 * s); g.C(x + 20 * s, y - 3 * s, 4.5 * s, '#f6c453'); }
}

// ---------------------------------------------------------------- scene 1
function drawLane(g, alt, t) {
  g.grad(0, 0, SCENE_W, SCENE_H, [[0, '#23204d'], [0.45, '#57406e'], [0.72, '#c96f4a'], [1, '#e89a5a']]);
  stars(g, 11, 70, 230);
  if (!alt('bigstar')) g.star(96, 74, 11, '#ffe9a8');
  // moon: crescent vs full
  g.glow(492, 82, 74, 'rgba(255,236,180,0.35)');
  g.C(492, 82, 30, '#f7e3ac');
  if (!alt('moon')) g.C(476, 72, 27, '#2c2757');
  g.C(500, 92, 5, 'rgba(210,180,120,0.5)'); g.C(486, 66, 4, 'rgba(210,180,120,0.45)');
  cloud(g, 180, 96, 0.9, 'rgba(70,54,102,0.75)');
  cloud(g, 380, 140, 0.7, 'rgba(90,64,110,0.6)');
  // distant rooftops
  g.P([[0, 300], [60, 262], [120, 300], [180, 258], [250, 300], [320, 266], [390, 300], [460, 260], [530, 300], [580, 272], [580, 340], [0, 340]], '#3a2c55');
  // chimney + smoke on the tea house
  g.R(408, 196, 26, 54, '#5d3a4a'); g.R(404, 190, 34, 10, '#4a2c3c');
  const puffs = alt('smoke') ? 2 : 4;
  for (let i = 0; i < puffs; i++) {
    const ph = (t * 0.14 + i / 4) % 1;
    g.C(421 + Math.sin(ph * 6 + i) * 7 + ph * 16, 182 - ph * 52, 7 + ph * 13, `rgba(235,225,235,${0.5 - ph * 0.38})`);
  }
  // row of shop houses
  const houses = [
    { x: 8, w: 132, h: 196, wall: '#8a4a56', roof: '#4a2c44' },
    { x: 148, w: 140, h: 228, wall: '#a86a4a', roof: '#54304a' },
    { x: 296, w: 136, h: 204, wall: '#6e5570', roof: '#3e2a4c' },
    { x: 440, w: 132, h: 218, wall: '#96604e', roof: '#4a2c44' },
  ];
  const base = 492;
  houses.forEach((hs, hi) => {
    const top = base - hs.h;
    g.R(hs.x, top, hs.w, hs.h, hs.wall);
    g.P([[hs.x - 8, top + 6], [hs.x + hs.w / 2, top - 42], [hs.x + hs.w + 8, top + 6]], hs.roof);
    // windows
    for (let rI = 0; rI < 2; rI++) for (let cI = 0; cI < 2; cI++) {
      const wx = hs.x + 18 + cI * (hs.w - 58), wy = top + 26 + rI * 62;
      const dark = alt('window') && hi === 1 && rI === 0 && cI === 1;
      g.R(wx - 3, wy - 3, 34, 44, '#3c2840');
      g.R(wx, wy, 28, 38, dark ? '#2e2a4a' : '#ffd98a');
      if (!dark) g.glow(wx + 14, wy + 19, 30, 'rgba(255,205,110,0.28)');
      g.L(wx + 14, wy, wx + 14, wy + 38, '#3c2840', 3);
      g.L(wx, wy + 19, wx + 28, wy + 19, '#3c2840', 3);
    }
    // door
    const dx = hs.x + hs.w / 2 - 17;
    g.R(dx, base - 66, 34, 66, '#41283e', 14);
    g.C(dx + 26, base - 32, 3, '#f6c453');
  });
  // awnings (house 3 stripes swap colour)
  houses.forEach((hs, hi) => {
    const ay = base - 84;
    for (let i = 0; i < 6; i++) {
      let col = i % 2 ? '#f2e3c8' : ['#c73e54', '#2e8b8b', '#c73e54', '#e08a3c'][hi];
      if (alt('awning') && hi === 2) col = i % 2 ? '#2e8b8b' : '#f2e3c8';
      g.P([[hs.x + 6 + i * (hs.w - 12) / 6, ay], [hs.x + 6 + (i + 1) * (hs.w - 12) / 6, ay],
           [hs.x + 2 + (i + 1) * (hs.w - 12) / 6, ay + 20], [hs.x + 2 + i * (hs.w - 12) / 6, ay + 20]], col);
    }
  });
  // tea sign on house 2: cup vs star
  g.L(196, 300, 196, 330, '#2e2138', 4);
  g.R(166, 330, 60, 44, '#f2e3c8', 6); g.c.strokeStyle = '#8a5a3c'; g.c.lineWidth = 3;
  g.c.strokeRect(166, 330, 60, 44);
  if (alt('sign')) g.star(196, 352, 14, '#c73e54');
  else {
    g.P([[182, 344], [210, 344], [206, 362], [186, 362]], '#2e8b8b');
    g.c.strokeStyle = '#2e8b8b'; g.c.lineWidth = 3.5;
    g.c.beginPath(); g.c.arc(213, 352, 6, -1.2, 1.2); g.c.stroke();
    g.L(190, 338, 190, 332, 'rgba(120,90,90,0.7)', 2.5); g.L(200, 338, 200, 332, 'rgba(120,90,90,0.7)', 2.5);
  }
  // strings of lanterns across the lane
  const strings = [{ y: 150, sag: 46 }, { y: 216, sag: 40 }];
  strings.forEach((st, si) => {
    g.c.strokeStyle = 'rgba(30,22,44,0.85)'; g.c.lineWidth = 2;
    g.c.beginPath(); g.c.moveTo(-6, st.y);
    g.c.quadraticCurveTo(SCENE_W / 2, st.y + st.sag * 2, SCENE_W + 6, st.y - 8); g.c.stroke();
    for (let i = 0; i < 7; i++) {
      const u = 0.08 + i * 0.14;
      const x = -6 + u * (SCENE_W + 12);
      const y = (1 - u) * (1 - u) * st.y + 2 * (1 - u) * u * (st.y + st.sag * 2) + u * u * (st.y - 8);
      let col = ['#e8546a', '#f6a83c', '#e8546a', '#f2d06b', '#e8546a', '#f6a83c', '#e8546a'][i];
      if (si === 0 && i === 3 && alt('lantern')) col = '#2ec4b6';
      const fl = 0.9 + 0.1 * Math.sin(t * 3 + i * 1.7 + si * 2);
      g.glow(x, y + 18, 30 * fl, 'rgba(255,190,100,0.30)');
      g.L(x, y, x, y + 6, '#2e2138', 2);
      g.E(x, y + 18, 13, 12, col);
      g.L(x - 13, y + 18, x + 13, y + 18, 'rgba(90,30,40,0.35)', 2);
      g.R(x - 5, y + 4, 10, 4, '#8a5a3c'); g.R(x - 5, y + 28, 10, 4, '#8a5a3c');
      g.L(x, y + 32, x, y + 40, '#c73e54', 2.5);
    }
  });
  // cobblestone street
  g.grad(0, base, SCENE_W, SCENE_H - base, [[0, '#5a4460'], [1, '#3c2c4c']]);
  const r = rng(77);
  for (let i = 0; i < 90; i++) {
    const x = r() * SCENE_W, y = base + 8 + r() * (SCENE_H - base - 16);
    g.E(x, y, 14 + r() * 16, 5 + r() * 4, `rgba(255,220,190,${0.05 + r() * 0.07})`);
  }
  g.E(300, 552, 86, 13, 'rgba(255,200,130,0.20)'); // puddle of lantern light
  g.E(300, 552, 60, 8, 'rgba(255,225,170,0.22)');
  // flower pots
  [[52, 512], [330, 516], [528, 510]].forEach(([x, y], i) => {
    g.P([[x - 13, y], [x + 13, y], [x + 9, y + 20], [x - 9, y + 20]], '#b45a3c');
    g.R(x - 15, y - 6, 30, 8, '#c96a46', 2);
    const blooms = i === 1 && alt('flowers') ? 2 : 5;
    const rr = rng(300 + i);
    for (let k = 0; k < blooms; k++) {
      const fx = x - 12 + rr() * 24, fy = y - 16 - rr() * 12;
      g.L(x, y - 4, fx, fy, '#3f7a4a', 2.5);
      g.C(fx, fy, 5.5, ['#e8546a', '#f6c453', '#f2e3c8'][k % 3]);
      g.C(fx, fy, 2, '#8a4a2c');
    }
  });
  // bicycle leaning by house 4
  const bx = 478, by = 520;
  g.ring(bx - 26, by, 19, '#2e2138', 4); g.ring(bx + 28, by, 19, '#2e2138', 4);
  g.L(bx - 26, by, bx - 2, by - 26, '#2e8b8b', 4); g.L(bx - 2, by - 26, bx + 24, by - 24, '#2e8b8b', 4);
  g.L(bx + 24, by - 24, bx + 28, by, '#2e8b8b', 4); g.L(bx - 2, by - 26, bx + 4, by, '#2e8b8b', 4);
  g.L(bx - 12, by - 30, bx + 2, by - 30, '#41283e', 5);
  g.L(bx + 24, by - 24, bx + 30, by - 36, '#41283e', 4);
  g.R(bx + 16, by - 22, 26, 16, '#c9975a', 3); // basket
  // cat on the wall, bell or no bell
  g.R(96, 470, 120, 12, '#6e4a5e'); g.R(96, 482, 120, 10, '#5d3e50');
  cat(g, 150, 448, 1, '#503a5e', { bell: !alt('catbell') });
}

// ---------------------------------------------------------------- scene 2
function drawHarbor(g, alt, t) {
  g.grad(0, 0, SCENE_W, 330, [[0, '#7ec8e8'], [0.7, '#bfe6f2'], [1, '#fdeecb']]);
  // sun, rays or none
  g.glow(96, 88, 90, 'rgba(255,220,130,0.55)');
  if (!alt('sunrays')) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.05;
    g.L(96 + Math.cos(a) * 44, 88 + Math.sin(a) * 44, 96 + Math.cos(a) * 60, 88 + Math.sin(a) * 60, '#f6b83c', 5);
  }
  g.C(96, 88, 36, '#ffd94d'); g.C(84, 78, 5, '#8a5a2c'); g.C(108, 78, 5, '#8a5a2c');
  g.c.strokeStyle = '#8a5a2c'; g.c.lineWidth = 3.5; g.c.beginPath();
  g.c.arc(96, 92, 14, 0.25, Math.PI - 0.25); g.c.stroke();
  cloud(g, 268, 74, 1, 'rgba(255,255,255,0.95)');
  cloud(g, 452, 120, 0.75, 'rgba(255,255,255,0.9)');
  if (alt('cloud')) cloud(g, 150, 168, 0.6, 'rgba(255,255,255,0.92)');
  // gulls
  const gull = (x, y, s, ph) => {
    const f = Math.sin(t * 4 + ph) * 5 * s;
    g.c.strokeStyle = '#3c5a72'; g.c.lineWidth = 3 * s; g.c.lineCap = 'round';
    g.c.beginPath(); g.c.moveTo(x - 16 * s, y + f);
    g.c.quadraticCurveTo(x - 5 * s, y - 7 * s, x, y);
    g.c.quadraticCurveTo(x + 5 * s, y - 7 * s, x + 16 * s, y + f); g.c.stroke();
  };
  gull(210, 130, 1, 0); gull(320, 96, 0.8, 2); gull(392, 168, 0.9, 4);
  if (!alt('gull')) gull(492, 66, 0.85, 1);
  // sea
  g.grad(0, 318, SCENE_W, 190, [[0, '#3fa7c4'], [1, '#1f6f96']]);
  const r = rng(42);
  for (let i = 0; i < 46; i++) {
    const x = r() * SCENE_W, y = 330 + r() * 160, w = 16 + r() * 30;
    const off = Math.sin(t * 1.4 + i * 1.3) * 5;
    g.L(x + off, y, x + off + w, y, `rgba(255,255,255,${0.18 + r() * 0.3})`, 3);
  }
  g.E(120, 372, 90, 10, 'rgba(255,225,150,0.35)');
  // lighthouse on rocks
  g.P([[452, 470], [486, 398], [540, 392], [580, 440], [580, 480]], '#5d6a78');
  g.P([[470, 470], [500, 416], [548, 420], [580, 462], [580, 480]], '#48545f');
  const lx = 512;
  for (let i = 0; i < 4; i++) {
    const y = 392 - i * 44, wTop = 26 - i * 2.4, wBot = 28.4 - i * 2.4;
    let col = i % 2 ? '#f4f1e6' : '#d84a4a';
    if (alt('lighthouse') && i === 1) col = '#2e8b8b';
    g.P([[lx - wBot, y], [lx + wBot, y], [lx + wTop, y - 44], [lx - wTop, y - 44]], col);
  }
  g.R(lx - 20, 196, 40, 26, '#33414f'); g.R(lx - 14, 200, 28, 18, '#ffe9a8');
  g.glow(lx, 209, 46, 'rgba(255,233,168,0.5)');
  g.P([[lx - 26, 196], [lx, 168], [lx + 26, 196]], '#33414f');
  g.R(lx - 8, 352, 16, 40, '#33414f', 7);
  // sailboats
  const boat = (x, y, s, hull, stripe, flagCol, name) => {
    const bob = Math.sin(t * 1.6 + x) * 3;
    y += bob;
    g.L(x, y - 96 * s, x, y - 6 * s, '#6e4a2c', 4 * s);
    g.P([[x + 4 * s, y - 92 * s], [x + 4 * s, y - 14 * s], [x + 52 * s, y - 14 * s]], '#fdf8ec');
    if (stripe) g.P([[x + 4 * s, y - 44 * s], [x + 4 * s, y - 28 * s], [x + 34 * s, y - 28 * s], [x + 24 * s, y - 44 * s]], stripe);
    g.P([[x - 4 * s, y - 84 * s], [x - 4 * s, y - 14 * s], [x - 40 * s, y - 14 * s]], '#f2e3c8');
    g.P([[x, y - 96 * s], [x + 22 * s, y - 90 * s], [x, y - 83 * s]], flagCol);
    g.P([[x - 52 * s, y], [x + 58 * s, y], [x + 42 * s, y + 24 * s], [x - 36 * s, y + 24 * s]], hull);
    g.R(x - 52 * s, y - 6 * s, 110 * s, 8 * s, '#6e4a2c', 3);
    if (name) g.T(name, x + 2 * s, y + 12 * s, 13 * s, '#fdf8ec');
    g.E(x, y + 30 * s, 56 * s, 6 * s, 'rgba(255,255,255,0.35)');
  };
  boat(150, 398, 1, '#c73e54', alt('sail') ? null : '#2e8b8b', alt('flag') ? '#f6c453' : '#c73e54', alt('boatname') ? 'WAVE' : 'MIST');
  boat(330, 356, 0.66, '#2e6f8e', '#f6a83c', '#2e8b8b', null);
  boat(64, 452, 0.8, '#e08a3c', '#c73e54', '#2e6f8e', null);
  // buoy
  const byy = 452 + Math.sin(t * 2) * 4;
  g.P([[334, byy], [362, byy], [354, byy + 30], [342, byy + 30]], alt('buoy') ? '#2e8b8b' : '#d84a4a');
  g.R(336, byy + 10, 24, 8, '#f4f1e6');
  g.L(348, byy, 348, byy - 16, '#33414f', 3); g.C(348, byy - 19, 5, '#ffd94d');
  // dock
  g.R(0, 508, SCENE_W, 92, '#8a6242');
  for (let i = 0; i < 9; i++) g.L(0, 518 + i * 10, SCENE_W, 518 + i * 10, 'rgba(70,44,26,0.45)', 2);
  for (let i = 0; i < 7; i++) g.R(30 + i * 84, 508, 10, 92, 'rgba(70,44,26,0.35)');
  // crates & barrels
  const crate = (x, y, s, label) => {
    g.R(x, y, 58 * s, 52 * s, '#c9975a', 3);
    g.c.strokeStyle = '#8a6242'; g.c.lineWidth = 3;
    g.c.strokeRect(x + 3, y + 3, 58 * s - 6, 52 * s - 6);
    g.L(x, y, x + 58 * s, y + 52 * s, 'rgba(138,98,66,0.6)', 3);
    g.L(x + 58 * s, y, x, y + 52 * s, 'rgba(138,98,66,0.6)', 3);
    if (label === 'fish') {
      g.E(x + 29 * s, y + 26 * s, 15 * s, 7 * s, '#2e6f8e');
      g.P([[x + 42 * s, y + 26 * s], [x + 52 * s, y + 18 * s], [x + 52 * s, y + 34 * s]], '#2e6f8e');
      g.C(x + 20 * s, y + 24 * s, 2.2 * s, '#fff');
    } else if (label === 'anchor') {
      g.L(x + 29 * s, y + 12 * s, x + 29 * s, y + 38 * s, '#33414f', 4);
      g.ring(x + 29 * s, y + 11 * s, 5 * s, '#33414f', 3);
      g.c.strokeStyle = '#33414f'; g.c.lineWidth = 4; g.c.beginPath();
      g.c.arc(x + 29 * s, y + 26 * s, 14 * s, 0.3, Math.PI - 0.3); g.c.stroke();
    }
  };
  crate(36, 452, 1.1, alt('crate') ? 'anchor' : 'fish');
  crate(112, 470, 0.85, null);
  crate(64, 404, 0.8, null);
  [[492, 470], [540, 478]].forEach(([x, y]) => {
    g.E(x, y, 24, 8, '#a87a4e'); g.R(x - 24, y, 48, 44, '#b98a58');
    g.E(x, y + 44, 24, 8, '#8a6242');
    g.L(x - 24, y + 12, x + 24, y + 12, '#6e4a2c', 4); g.L(x - 24, y + 32, x + 24, y + 32, '#6e4a2c', 4);
  });
  // rope coil + lantern post
  g.ring(300, 556, 26, '#c9b18a', 7); g.ring(300, 556, 15, '#b89a6e', 6);
  g.L(238, 508, 238, 428, '#33414f', 6); g.L(238, 428, 266, 428, '#33414f', 5);
  g.glow(268, 452, 40, 'rgba(255,220,140,0.5)');
  g.R(256, 434, 24, 32, '#33414f', 4); g.R(260, 438, 16, 24, '#ffe9a8', 3);
  cat(g, 392, 486, 0.9, '#e08a3c', { tailUp: true });
}

// ---------------------------------------------------------------- scene 3
function drawBookshop(g, alt, t) {
  g.grad(0, 0, SCENE_W, SCENE_H, [[0, '#4a3a52'], [1, '#372a42']]);
  // wallpaper diamonds
  const r0 = rng(5);
  for (let i = 0; i < 60; i++) {
    const x = r0() * SCENE_W, y = r0() * 470;
    g.P([[x, y - 6], [x + 5, y], [x, y + 6], [x - 5, y]], 'rgba(255,230,200,0.06)');
  }
  g.R(0, 492, SCENE_W, 108, '#5d4034');
  for (let i = 0; i < 8; i++) g.L(i * 76, 492, i * 76 - 30, 600, 'rgba(40,24,18,0.5)', 3);
  // arched window with night outside
  const wx = 400, wy = 54;
  g.c.fillStyle = '#241c38'; g.c.beginPath();
  g.c.moveTo(wx, wy + 240); g.c.lineTo(wx, wy + 70);
  g.c.arc(wx + 70, wy + 70, 70, Math.PI, 0);
  g.c.lineTo(wx + 140, wy + 240); g.c.closePath(); g.c.fill();
  g.c.save(); g.c.clip();
  stars(g, 21, 40, 300);
  if (!alt('winstar')) g.star(wx + 34, wy + 66, 9, '#ffe9a8');
  g.C(wx + 104, wy + 58, 20, '#f7e3ac'); g.C(wx + 94, wy + 50, 17, '#241c38');
  g.P([[wx, wy + 240], [wx + 40, wy + 196], [wx + 86, wy + 240]], '#171126');
  g.P([[wx + 70, wy + 240], [wx + 116, wy + 204], [wx + 140, wy + 240]], '#1d1630');
  g.c.restore();
  g.c.strokeStyle = '#8a6242'; g.c.lineWidth = 8; g.c.beginPath();
  g.c.moveTo(wx, wy + 240); g.c.lineTo(wx, wy + 70);
  g.c.arc(wx + 70, wy + 70, 70, Math.PI, 0);
  g.c.lineTo(wx + 140, wy + 240); g.c.stroke();
  g.L(wx + 70, wy, wx + 70, wy + 240, '#8a6242', 5);
  g.L(wx, wy + 150, wx + 140, wy + 150, '#8a6242', 5);
  g.R(wx - 10, wy + 240, 160, 12, '#8a6242', 3);
  // OPEN sign hanging in window
  g.L(wx + 44, wy + 150, wx + 52, wy + 176, '#c9b18a', 2);
  g.L(wx + 96, wy + 150, wx + 88, wy + 176, '#c9b18a', 2);
  g.R(wx + 34, wy + 176, 72, 34, '#f2e3c8', 5);
  g.T(alt('opensign') ? 'SHUT' : 'OPEN', wx + 70, wy + 194, 19, '#8a4a3c');
  // bookshelves (left wall)
  const shelf = (x, y, w, rows, seed) => {
    g.R(x - 8, y - 10, w + 16, rows * 74 + 26, '#4e3428', 4);
    const cols = ['#c73e54', '#2e8b8b', '#e0a83c', '#5a7a4a', '#7a5a9e', '#c96a46', '#3c6e9e', '#a84a6e'];
    for (let row = 0; row < rows; row++) {
      const sy = y + row * 74;
      g.R(x - 4, sy + 58, w + 8, 9, '#6e4a34');
      const rr = rng(seed + row * 13);
      let bx = x + 4;
      while (bx < x + w - 18) {
        const bw = 13 + rr() * 10, bh = 40 + rr() * 16;
        let col = cols[Math.floor(rr() * cols.length)];
        const isTarget = seed === 100 && row === 1 && bx > x + 96 && bx < x + 122;
        if (isTarget && alt('book')) col = '#f2e3c8';
        if (rr() < 0.08) { bx += 16; continue; }
        g.R(bx, sy + 58 - bh, bw, bh, col, 2);
        g.R(bx + 2, sy + 58 - bh + 6, bw - 4, 3, 'rgba(255,240,210,0.55)');
        g.R(bx + 2, sy + 48, bw - 4, 3, 'rgba(255,240,210,0.4)');
        bx += bw + 2.5;
      }
    }
  };
  shelf(24, 66, 300, 3, 100);
  shelf(24, 318, 196, 2, 200);
  // ladder against shelves
  g.L(300, 492, 344, 120, '#8a6242', 7); g.L(332, 492, 376, 120, '#8a6242', 7);
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    g.L(300 + 44 * u, 470 - 330 * u, 332 + 44 * u, 470 - 330 * u, '#a87a4e', 5);
  }
  // wall clock: hands at 7:05 vs 7:35
  g.C(356, 96, 40, '#f2e3c8'); g.ring(356, 96, 40, '#6e4a34', 7);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.C(356 + Math.sin(a) * 31, 96 - Math.cos(a) * 31, i % 3 ? 1.8 : 3, '#6e4a34');
  }
  const mins = alt('clock') ? 35 : 5;
  const ha = ((7 + mins / 60) / 12) * Math.PI * 2, ma = (mins / 60) * Math.PI * 2;
  g.L(356, 96, 356 + Math.sin(ha) * 19, 96 - Math.cos(ha) * 19, '#372a42', 5);
  g.L(356, 96, 356 + Math.sin(ma) * 28, 96 - Math.cos(ma) * 28, '#c73e54', 3.5);
  g.C(356, 96, 4, '#372a42');
  // rug with diamond pattern
  g.E(330, 548, 210, 46, '#7a3a4e'); g.E(330, 548, 188, 38, '#8a4658'); g.E(330, 548, 150, 28, '#7a3a4e');
  [[250, 548], [330, 548], [410, 548]].forEach(([x, y], i) => {
    if (i === 1 && alt('rug')) return;
    g.P([[x, y - 13], [x + 17, y], [x, y + 13], [x - 17, y]], '#e0a83c');
    g.P([[x, y - 6], [x + 8, y], [x, y + 6], [x - 8, y]], '#f2e3c8');
  });
  // armchair + sleeping cat
  g.R(238, 400, 118, 96, '#2e6f6e', 22);
  g.R(226, 446, 34, 62, '#27605f', 14); g.R(334, 446, 34, 62, '#27605f', 14);
  g.R(252, 452, 90, 44, '#35807e', 14);
  g.R(258, 410, 78, 52, '#35807e', 16);
  g.L(252, 508, 246, 530, '#4e3428', 7); g.L(342, 508, 348, 530, '#4e3428', 7);
  const breathe = Math.sin(t * 1.8) * 1.6;
  g.E(297, 462 + breathe * 0.4, 34, 15 + breathe * 0.4, '#e8e0d0');
  g.C(326, 454, 13, '#e8e0d0');
  g.P([[316, 446], [319, 434], [326, 444]], '#e8e0d0');
  g.P([[330, 444], [337, 434], [338, 447]], '#e8e0d0');
  if (alt('cateyes')) g.C(330, 453, 2.4, '#372a42');
  else g.L(326, 454, 334, 454, '#372a42', 2.2);
  g.c.strokeStyle = '#e8e0d0'; g.c.lineWidth = 7; g.c.lineCap = 'round';
  g.c.beginPath(); g.c.moveTo(264, 468); g.c.quadraticCurveTo(244, 478, 252, 492); g.c.stroke();
  g.T('z', 348, 432 - (t * 8 % 14), 15, 'rgba(240,230,255,0.8)');
  g.T('z', 360, 420 - (t * 8 % 14), 19, 'rgba(240,230,255,0.55)');
  // side table, teapot, cup with steam
  g.E(452, 452, 52, 12, '#6e4a34'); g.L(452, 458, 452, 516, '#54382a', 8);
  g.L(424, 522, 480, 522, '#54382a', 7);
  g.E(436, 432, 24, 17, '#c73e54');
  g.P([[414, 428], [398, 418], [412, 440]], '#c73e54');
  g.c.strokeStyle = '#c73e54'; g.c.lineWidth = 5; g.c.beginPath();
  g.c.arc(462, 430, 11, -1.1, 1.1); g.c.stroke();
  g.C(436, 414, 5, '#8a2c3e');
  g.P([[476, 438], [500, 438], [496, 454], [480, 454]], '#f2e3c8');
  if (!alt('steam')) {
    g.c.strokeStyle = 'rgba(245,240,255,0.75)'; g.c.lineWidth = 3; g.c.lineCap = 'round';
    for (const dx of [484, 493]) {
      g.c.beginPath(); g.c.moveTo(dx, 432);
      g.c.quadraticCurveTo(dx - 4, 420, dx + Math.sin(t * 2.4 + dx) * 3, 408); g.c.stroke();
    }
  }
  // floor lamp
  g.L(150, 516, 150, 356, '#372a42', 6); g.E(150, 520, 30, 7, '#372a42');
  const shade = alt('lamp') ? '#2e8b8b' : '#e0a83c';
  g.glow(150, 336, 86, 'rgba(255,205,110,0.35)');
  g.P([[118, 356], [182, 356], [166, 306], [134, 306]], shade);
  g.E(150, 356, 32, 6, '#f7d98a');
  // plant in corner: leaf count differs
  g.P([[512, 500], [552, 500], [545, 544], [519, 544]], '#b45a3c');
  g.R(508, 490, 48, 12, '#c96a46', 3);
  const leaves = alt('plant') ? 4 : 7;
  for (let i = 0; i < leaves; i++) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.34;
    const lx2 = 532 + Math.cos(a) * 52, ly2 = 492 + Math.sin(a) * 62;
    g.L(532, 494, lx2, ly2, '#3f7a4a', 4);
    g.E(lx2, ly2, 15, 7, i % 2 ? '#4a8a54' : '#3f7a4a', a + 0.5);
  }
  // stack of books on floor
  [[70, 540, '#7a5a9e'], [76, 522, '#c73e54'], [68, 505, '#2e8b8b']].forEach(([x, y, col], i) => {
    g.R(x, y, 74 - i * 6, 16, col, 3);
    g.R(x + 6, y + 3, 50 - i * 6, 10, '#f2e3c8', 2);
  });
}

// ---------------------------------------------------------------- scene 4
function drawGarden(g, alt, t) {
  g.grad(0, 0, SCENE_W, 340, [[0, '#8fd4f0'], [1, '#dff6e8']]);
  g.glow(516, 72, 84, 'rgba(255,225,140,0.6)');
  g.C(516, 72, 34, '#ffd94d');
  cloud(g, 150, 76, 1, 'rgba(255,255,255,0.96)');
  cloud(g, 360, 122, 0.72, 'rgba(255,255,255,0.92)');
  if (!alt('cloud')) cloud(g, 452, 176, 0.55, 'rgba(255,255,255,0.9)');
  // kite with bow tail
  const kx = 408 + Math.sin(t * 0.9) * 8, ky = 92 + Math.cos(t * 1.1) * 6;
  g.c.strokeStyle = 'rgba(90,70,60,0.6)'; g.c.lineWidth = 1.8;
  g.c.beginPath(); g.c.moveTo(kx, ky + 34);
  g.c.quadraticCurveTo(kx - 60, ky + 120, 300, 372); g.c.stroke();
  g.P([[kx, ky - 40], [kx + 32, ky], [kx, ky + 42], [kx - 32, ky]], '#e8546a');
  g.P([[kx, ky - 40], [kx + 32, ky], [kx, ky]], '#f6a83c');
  g.P([[kx, ky], [kx, ky + 42], [kx - 32, ky]], '#2ec4b6');
  const bows = alt('kite') ? 2 : 4;
  for (let i = 0; i < bows; i++) {
    const bx = kx - 8 - i * 13, by = ky + 58 + i * 26;
    g.P([[bx, by], [bx - 11, by - 7], [bx - 11, by + 7]], '#f6c453');
    g.P([[bx, by], [bx + 11, by - 7], [bx + 11, by + 7]], '#c73e54');
  }
  // hills + fence
  g.E(90, 380, 260, 90, '#8fce7a'); g.E(500, 392, 280, 96, '#7cc46c');
  g.R(0, 356, SCENE_W, 244, '#6cb45e');
  g.grad(0, 356, SCENE_W, 244, [[0, 'rgba(255,255,220,0.20)'], [1, 'rgba(30,80,40,0.18)']]);
  for (let i = 0; i < 10; i++) {
    const x = 356 + i * 24;
    g.R(x, 322, 13, 52, '#f2e8d8', 3); g.P([[x, 322], [x + 6.5, 310], [x + 13, 322]], '#f2e8d8');
  }
  g.R(350, 336, 232, 8, '#e6dbc6'); g.R(350, 356, 232, 8, '#e6dbc6');
  // big tree with apples
  g.P([[92, 470], [108, 330], [128, 330], [146, 470]], '#7a5238');
  g.L(116, 356, 66, 296, '#7a5238', 13); g.L(120, 340, 178, 282, '#7a5238', 12);
  const blobs = [[70, 262, 62], [140, 216, 76], [212, 262, 60], [104, 300, 58], [182, 306, 54], [140, 160, 56]];
  blobs.forEach(([x, y, r], i) => g.C(x, y, r, ['#4a9e54', '#57ad60', '#418f4c'][i % 3]));
  const rr = rng(9);
  for (let i = 0; i < 26; i++) {
    const [bx, by, br] = blobs[i % blobs.length];
    const a = rr() * 6.28, d = rr() * br * 0.75;
    g.C(bx + Math.cos(a) * d, by + Math.sin(a) * d, 7, 'rgba(255,255,230,0.13)');
  }
  const apples = [[84, 238], [150, 196], [206, 250], [118, 300], [176, 316], [66, 300], [140, 140]];
  apples.forEach(([x, y], i) => {
    if (i === 1 && alt('apple')) return;
    g.C(x, y, 9, '#d83a4a'); g.E(x - 3, y - 3, 3, 2, 'rgba(255,255,255,0.7)');
    g.L(x, y - 8, x + 2, y - 14, '#5d4034', 2.5);
    g.E(x + 7, y - 12, 6, 3, '#3f7a4a', -0.5);
  });
  g.E(120, 478, 104, 16, 'rgba(30,80,40,0.28)');
  // flower field
  const rf = rng(31);
  for (let i = 0; i < 90; i++) {
    const x = rf() * SCENE_W, y = 392 + rf() * 196;
    if (x > 196 && x < 470 && y > 436) continue;
    const col = ['#f6c453', '#f2e3c8', '#e88ca0', '#b49ae0'][Math.floor(rf() * 4)];
    g.C(x, y, 3.4, col); g.C(x, y, 1.4, '#e08a3c');
    g.L(x, y + 3, x, y + 9, '#3f7a4a', 2);
  }
  // one big sunflower
  const sx = 512, sy = 452;
  g.L(sx, sy + 92, sx, sy, '#3f7a4a', 6);
  g.E(sx - 16, sy + 52, 16, 7, '#4a8a54', -0.6); g.E(sx + 16, sy + 68, 16, 7, '#4a8a54', 0.6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.E(sx + Math.cos(a) * 24, sy + Math.sin(a) * 24, 13, 6, alt('sunflower') ? '#e88ca0' : '#f6c453', a);
  }
  g.C(sx, sy, 17, '#7a4a26'); g.C(sx - 5, sy - 4, 2.4, '#5d3a1e'); g.C(sx + 6, sy + 3, 2.4, '#5d3a1e'); g.C(sx, sy + 8, 2.4, '#5d3a1e');
  // picnic blanket (checker)
  g.c.save();
  g.c.beginPath(); g.c.moveTo(216, 470); g.c.lineTo(452, 452); g.c.lineTo(486, 556); g.c.lineTo(196, 572); g.c.closePath(); g.c.clip();
  for (let rI = 0; rI < 6; rI++) for (let cI = 0; cI < 8; cI++) {
    g.R(196 + cI * 38, 448 + rI * 22, 38, 22, (rI + cI) % 2 ? '#f6efe0' : '#d84a5a');
  }
  g.c.restore();
  // basket, lid open or shut
  g.P([[248, 500], [316, 500], [306, 544], [258, 544]], '#c9975a');
  for (let i = 0; i < 4; i++) g.L(254 + i * 4, 508 + i * 10, 310 - i * 4, 508 + i * 10, 'rgba(122,82,56,0.55)', 3);
  g.c.strokeStyle = '#a87a4e'; g.c.lineWidth = 6; g.c.beginPath();
  g.c.arc(282, 500, 30, Math.PI, 0); g.c.stroke();
  if (alt('basket')) g.R(244, 488, 76, 14, '#b98a58', 6);
  else { g.E(266, 492, 17, 10, '#e8b46a'); g.E(296, 490, 15, 9, '#d89a4e'); g.C(282, 486, 9, '#d83a4a'); }
  // cake with cherries
  g.E(392, 528, 52, 13, '#f2e8d8');
  g.R(352, 492, 80, 34, '#f6d8e0', 6); g.R(352, 492, 80, 13, '#fff4f6', 6);
  const cherries = alt('cake') ? 2 : 4;
  for (let i = 0; i < cherries; i++) {
    const cx = 364 + i * 19;
    g.C(cx, 488, 7.5, '#c73e54'); g.E(cx - 2.5, 485, 2.4, 1.6, 'rgba(255,255,255,0.8)');
    g.L(cx, 481, cx + 4, 474, '#3f7a4a', 2);
  }
  // lemonade jar + glasses
  g.R(330, 452, 34, 48, 'rgba(250,230,160,0.9)', 7);
  g.R(330, 452, 34, 10, 'rgba(255,255,255,0.55)', 5);
  g.C(342, 478, 8, '#f6d94d'); g.ring(342, 478, 8, '#e0a83c', 2.5);
  g.L(356, 452, 368, 428, '#e8546a', 4.5);
  g.P([[428, 478], [446, 478], [443, 502], [431, 502]], 'rgba(250,230,160,0.9)');
  // dog with a spot (or not)
  const dx = 128, dy = 528;
  g.E(dx, dy, 40, 24, '#e8dcc8');
  if (!alt('dogspot')) g.E(dx - 8, dy - 6, 17, 12, '#b98a58');
  g.C(dx + 40, dy - 18, 19, '#e8dcc8');
  g.E(dx + 30, dy - 26, 8, 15, '#b98a58', 0.4);
  g.E(dx + 56, dy - 12, 10, 7, '#e8dcc8');
  g.C(dx + 64, dy - 14, 3.6, '#372a42'); g.C(dx + 44, dy - 22, 3, '#372a42');
  g.L(dx + 28, dy - 4, dx + 40, dy + 2, '#c73e54', 6);
  [[-26, 20], [-8, 22], [22, 22], [36, 18]].forEach(([ox, oy]) => g.R(dx + ox - 5, dy + oy, 11, 22, '#e8dcc8', 5));
  const wag = Math.sin(t * 7) * 8;
  g.c.strokeStyle = '#e8dcc8'; g.c.lineWidth = 8; g.c.lineCap = 'round';
  g.c.beginPath(); g.c.moveTo(dx - 38, dy - 8);
  g.c.quadraticCurveTo(dx - 58, dy - 22 + wag, dx - 52, dy - 38 + wag); g.c.stroke();
  // butterflies
  const bf = (x, y, col, ph) => {
    const flap = 0.35 + Math.abs(Math.sin(t * 9 + ph)) * 0.65;
    const bx = x + Math.sin(t * 0.7 + ph) * 14, by = y + Math.cos(t * 1.1 + ph) * 8;
    g.E(bx - 10 * flap, by - 4, 11 * flap, 7, col, -0.5);
    g.E(bx + 10 * flap, by - 4, 11 * flap, 7, col, 0.5);
    g.E(bx - 8 * flap, by + 5, 8 * flap, 5.5, col, 0.5);
    g.E(bx + 8 * flap, by + 5, 8 * flap, 5.5, col, -0.5);
    g.E(bx, by, 2.6, 8, '#372a42');
  };
  bf(268, 300, alt('butterfly') ? '#2ec4b6' : '#e88ca0', 0);
  bf(478, 340, '#b49ae0', 2.4);
}

// ---------------------------------------------------------------- scene 5
function drawMarket(g, alt, t) {
  g.grad(0, 0, SCENE_W, SCENE_H, [[0, '#1d1a3e'], [0.55, '#3a2a55'], [1, '#54304a']]);
  stars(g, 55, 80, 260);
  g.C(64, 62, 24, '#f7e3ac'); g.C(52, 54, 21, '#221d44');
  // rooftops silhouette
  g.P([[0, 210], [70, 168], [140, 210], [220, 160], [300, 210], [380, 166], [460, 210], [530, 172], [580, 206], [580, 260], [0, 260]], '#2a2148');
  const rw = rng(3);
  for (let i = 0; i < 16; i++) g.R(14 + rw() * 540, 196 + rw() * 40, 10, 13, 'rgba(255,214,140,0.75)');
  // bunting across the top
  for (let s = 0; s < 2; s++) {
    const y0 = 96 + s * 64;
    g.c.strokeStyle = 'rgba(20,16,40,0.9)'; g.c.lineWidth = 2;
    g.c.beginPath(); g.c.moveTo(-6, y0);
    g.c.quadraticCurveTo(290, y0 + 84, 586, y0 - 10); g.c.stroke();
    for (let i = 0; i < 11; i++) {
      const u = 0.05 + i * 0.09;
      const x = -6 + u * 592;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + 84) + u * u * (y0 - 10);
      let col = ['#e8546a', '#f6c453', '#2ec4b6', '#f2e3c8'][i % 4];
      if (s === 0 && i === 5 && alt('bunting')) col = '#7a5a9e';
      g.P([[x - 11, y], [x + 11, y], [x, y + 24]], col);
    }
  }
  // string bulbs
  for (let i = 0; i < 13; i++) {
    const u = i / 12, x = 16 + u * 548;
    const y = 238 + Math.sin(u * Math.PI) * 34;
    if (i === 8 && alt('bulb')) continue;
    const fl = 0.85 + 0.15 * Math.sin(t * 2.6 + i * 1.9);
    g.glow(x, y, 22 * fl, 'rgba(255,214,140,0.4)');
    g.C(x, y, 5, '#ffe9a8');
  }
  // three stalls
  const stall = (x, w, awnA, awnB, kind) => {
    g.R(x, 330, w, 196, '#4a3049');
    g.R(x + 8, 342, w - 16, 116, '#5d3c52');
    // counter
    g.R(x - 6, 458, w + 12, 16, '#8a6242', 3);
    g.R(x, 474, w, 52, '#6e4a34');
    // awning scalloped stripes
    for (let i = 0; i < 7; i++) {
      const col = i % 2 ? awnB : awnA;
      const ax = x - 10 + i * ((w + 20) / 7);
      g.P([[ax, 330], [ax + (w + 20) / 7, 330], [ax + (w + 20) / 7 - 4, 292], [ax + 4, 292]], col);
      g.E(ax + (w + 20) / 14, 330, (w + 20) / 14, 9, col);
    }
    g.L(x + 6, 330, x + 6, 458, '#372a42', 6); g.L(x + w - 6, 330, x + w - 6, 458, '#372a42', 6);
    if (kind === 'jars') {
      const jarCols = ['#e8546a', '#f6a83c', '#2ec4b6', '#b49ae0'];
      for (let row = 0; row < 2; row++) {
        g.R(x + 14, 404 + row * 46, w - 28, 7, '#8a6242');
        for (let i = 0; i < 4; i++) {
          const jx = x + 24 + i * ((w - 48) / 3);
          let col = jarCols[(i + row) % 4];
          if (row === 0 && i === 2 && alt('jar')) col = '#f2e3c8';
          g.R(jx - 13, 368 + row * 46, 26, 36, 'rgba(240,248,255,0.28)', 6);
          g.R(jx - 10, 380 + row * 46, 20, 21, col, 5);
          g.C(jx - 4, 388 + row * 46, 3.4, 'rgba(255,255,255,0.65)');
          g.C(jx + 5, 394 + row * 46, 3.4, 'rgba(255,255,255,0.5)');
          g.R(jx - 11, 363 + row * 46, 22, 7, '#c9975a', 3);
        }
      }
    } else if (kind === 'fruit') {
      const piles = [['#f68a3c', 5], ['#d83a4a', 5], ['#a8d84a', 5]];
      piles.forEach(([col, n], pi) => {
        const px = x + 36 + pi * ((w - 72) / 2);
        g.P([[px - 34, 458], [px + 34, 458], [px + 26, 428], [px - 26, 428]], '#c9975a');
        const count = pi === 0 && alt('fruit') ? 3 : n;
        const pos = [[-18, 424], [0, 420], [18, 424], [-9, 408], [10, 408]];
        for (let i = 0; i < count; i++) {
          g.C(px + pos[i][0], pos[i][1], 11, col);
          g.E(px + pos[i][0] - 3.5, pos[i][1] - 4, 3.4, 2.2, 'rgba(255,255,255,0.65)');
          g.E(px + pos[i][0] + 5, pos[i][1] - 11, 5.5, 2.8, '#3f7a4a', -0.5);
        }
      });
      g.R(x + 16, 352, w - 32, 30, '#f2e3c8', 5);
      if (alt('sign')) g.star(x + w / 2, 367, 11, '#e08a3c');
      else { g.C(x + w / 2 - 6, 367, 9, '#f68a3c'); g.E(x + w / 2 + 2, 357, 6, 3, '#3f7a4a', -0.5); }
    } else {
      // lanterns for sale, hanging rows
      for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) {
        const lx = x + 36 + i * ((w - 72) / 2), ly = 372 + row * 52;
        let col = ['#e8546a', '#f6a83c', '#2ec4b6'][(i + row) % 3];
        const round = !(row === 0 && i === 1 && alt('lanternshape'));
        g.glow(lx, ly, 30, 'rgba(255,200,120,0.32)');
        g.L(lx, ly - 26, lx, ly - 14, '#2a2148', 2.5);
        if (round) g.E(lx, ly, 17, 15, col);
        else g.R(lx - 13, ly - 17, 26, 34, col, 5);
        g.R(lx - 6, ly - 19, 12, 5, '#8a5a3c'); g.R(lx - 6, ly + 14, 12, 5, '#8a5a3c');
        g.L(lx, ly + 19, lx, ly + 27, '#c73e54', 2.5);
      }
    }
  };
  stall(18, 168, '#c73e54', '#f2e3c8', 'jars');
  stall(206, 168, alt('awning') ? '#2ec4b6' : '#e08a3c', '#f2e3c8', 'fruit');
  stall(394, 168, '#2e8b8b', '#f2e3c8', 'lanterns');
  // ground + rug runner
  g.R(0, 526, SCENE_W, 74, '#3c2a48');
  g.P([[150, 600], [210, 526], [380, 526], [452, 600]], '#7a3a4e');
  g.P([[196, 600], [238, 540], [356, 540], [404, 600]], '#8a4658');
  const rp = rng(8);
  for (let i = 0; i < 40; i++) g.E(rp() * SCENE_W, 534 + rp() * 60, 12 + rp() * 14, 4, 'rgba(255,220,190,0.07)');
  // umbrella leaning on stall 3
  const umb = alt('umbrella') ? '#e8546a' : '#2e6f8e';
  g.L(566, 540, 548, 452, '#372a42', 5);
  g.c.strokeStyle = '#372a42'; g.c.lineWidth = 5; g.c.beginPath();
  g.c.arc(560, 544, 9, 0, Math.PI); g.c.stroke();
  g.P([[548, 452], [528, 522], [544, 514], [552, 524], [560, 514], [574, 522]], umb);
  // cat asleep on a crate, eyes open or shut
  g.R(96, 528, 74, 48, '#c9975a', 3);
  g.c.strokeStyle = '#8a6242'; g.c.lineWidth = 3; g.c.strokeRect(99, 531, 68, 42);
  cat(g, 128, 512, 0.92, '#4a3a5e', { eyesClosed: !alt('cateyes'), tailUp: false });
  // paper stars on the ground stalls' edge
  g.star(330, 556, 13, '#f6c453'); g.star(262, 574, 10, '#e88ca0');
}

// ---------------------------------------------------------------- scene 6
function drawSnow(g, alt, t) {
  g.grad(0, 0, SCENE_W, SCENE_H, [[0, '#141c3e'], [0.5, '#27406e'], [1, '#3c5a86']]);
  stars(g, 99, 110, 330);
  // aurora ribbons
  for (let band = 0; band < 3; band++) {
    g.c.beginPath();
    for (let x = 0; x <= SCENE_W; x += 16) {
      const y = 66 + band * 30 + Math.sin(x * 0.012 + t * 0.35 + band * 1.4) * 22;
      x ? g.c.lineTo(x, y) : g.c.moveTo(x, y);
    }
    g.c.strokeStyle = ['rgba(90,230,180,0.30)', 'rgba(120,200,255,0.24)', 'rgba(200,150,255,0.20)'][band];
    g.c.lineWidth = 20 - band * 4; g.c.lineCap = 'round'; g.c.stroke();
  }
  g.glow(508, 84, 66, 'rgba(255,240,200,0.35)');
  g.C(508, 84, 27, '#f7ecd0');
  if (!alt('moon')) g.C(494, 74, 24, '#1a2450');
  // snowy hills
  g.E(80, 470, 300, 120, '#dfeaf6'); g.E(520, 486, 300, 126, '#e8f1fa');
  g.R(0, 470, SCENE_W, 130, '#eef4fb');
  g.grad(0, 470, SCENE_W, 130, [[0, 'rgba(160,190,230,0.25)'], [1, 'rgba(120,150,210,0.30)']]);
  const spark = rng(17);
  for (let i = 0; i < 70; i++) g.C(spark() * SCENE_W, 452 + spark() * 140, 1.6, 'rgba(255,255,255,0.85)');
  // pine trees
  const pine = (x, y, s, decorated) => {
    g.R(x - 6 * s, y - 26 * s, 12 * s, 28 * s, '#5d4034');
    for (let i = 0; i < 3; i++) {
      const w = (86 - i * 20) * s, top = y - (66 + i * 52) * s;
      g.P([[x - w / 2, top + 62 * s], [x + w / 2, top + 62 * s], [x, top]], ['#2c5a4a', '#35705a', '#2c5a4a'][i]);
      g.P([[x - w / 2, top + 62 * s], [x + w / 2, top + 62 * s], [x + w / 4, top + 44 * s], [x - w / 4, top + 44 * s]], 'rgba(240,248,255,0.75)');
    }
    g.E(x, y - 196 * s, 12 * s, 6 * s, '#f4f9ff');
    if (decorated) {
      const cols = ['#e8546a', '#f6c453', '#2ec4b6', '#e88ca0'];
      const rr = rng(64);
      for (let i = 0; i < 12; i++) {
        const yy = y - (50 + rr() * 120) * s;
        const spread = (y - yy) * 0.24;
        g.C(x + (rr() - 0.5) * 2 * spread, yy, 4.6 * s, cols[i % 4]);
      }
      if (!alt('treestar')) g.star(x, y - 208 * s, 12 * s, '#ffd94d');
    }
  };
  pine(66, 492, 1.05, false);
  pine(140, 512, 0.8, true);
  pine(528, 500, 0.95, false);
  pine(462, 470, 0.62, false);
  // cabin
  const cx = 252, cy = 330;
  g.R(cx, cy, 196, 142, '#7a5238');
  for (let i = 0; i < 7; i++) g.L(cx, cy + 20 + i * 20, cx + 196, cy + 20 + i * 20, 'rgba(60,36,22,0.55)', 4);
  g.P([[cx - 22, cy + 8], [cx + 98, cy - 78], [cx + 218, cy + 8]], '#54382a');
  g.P([[cx - 22, cy + 8], [cx + 98, cy - 78], [cx + 218, cy + 8], [cx + 196, cy + 8], [cx + 98, cy - 58], [cx, cy + 8]], '#f4f9ff');
  // icicles along the eave
  const icicles = alt('icicle') ? 5 : 8;
  for (let i = 0; i < icicles; i++) {
    const ix = cx - 8 + i * 28;
    g.P([[ix, cy + 10], [ix + 9, cy + 10], [ix + 4.5, cy + 10 + 16 + (i % 3) * 7]], 'rgba(200,230,255,0.9)');
  }
  // chimney + smoke
  g.R(cx + 140, cy - 96, 30, 58, '#8a5a4e'); g.R(cx + 136, cy - 102, 38, 10, '#f4f9ff', 3);
  const puffs = alt('smoke') ? 2 : 4;
  for (let i = 0; i < puffs; i++) {
    const ph = (t * 0.12 + i / 4) % 1;
    g.C(cx + 155 + Math.sin(ph * 6 + i) * 6 + ph * 20, cy - 116 - ph * 54, 8 + ph * 14, `rgba(240,244,252,${0.55 - ph * 0.4})`);
  }
  // door with wreath
  g.R(cx + 76, cy + 58, 46, 84, '#54382a', 16);
  g.ring(cx + 99, cy + 88, 14, '#2c5a4a', 7);
  g.C(cx + 88, cy + 78, 3.4, '#e8546a'); g.C(cx + 110, cy + 80, 3.4, '#e8546a'); g.C(cx + 99, cy + 102, 3.4, '#f6c453');
  g.C(cx + 112, cy + 104, 3.4, '#f6c453');
  // windows, one with curtains drawn
  const win = (x, y, curtained) => {
    g.R(x - 4, y - 4, 52, 56, '#54382a');
    g.R(x, y, 44, 48, '#ffd98a');
    g.glow(x + 22, y + 24, 44, 'rgba(255,205,110,0.35)');
    if (curtained) {
      g.P([[x, y], [x + 20, y], [x + 8, y + 48], [x, y + 48]], '#c73e54');
      g.P([[x + 44, y], [x + 24, y], [x + 36, y + 48], [x + 44, y + 48]], '#c73e54');
    }
    g.L(x + 22, y, x + 22, y + 48, '#54382a', 4);
    g.L(x, y + 24, x + 44, y + 24, '#54382a', 4);
    g.R(x - 6, y + 50, 56, 8, '#f4f9ff', 3);
  };
  win(cx + 18, cy + 44, alt('curtain'));
  win(cx + 138, cy + 44, false);
  // owl on a branch
  g.L(28, 300, 118, 282, '#5d4034', 9);
  g.E(84, 256, 19, 24, '#8a6a4e');
  g.E(84, 264, 13, 16, '#d8c4a8');
  g.P([[68, 240], [72, 226], [80, 238]], '#8a6a4e');
  g.P([[100, 240], [96, 226], [88, 238]], '#8a6a4e');
  if (alt('owl')) { g.L(72, 250, 80, 250, '#372a42', 2.6); g.L(88, 250, 96, 250, '#372a42', 2.6); }
  else { g.C(76, 250, 5.5, '#fff'); g.C(92, 250, 5.5, '#fff'); g.C(76, 250, 2.8, '#372a42'); g.C(92, 250, 2.8, '#372a42'); }
  g.P([[80, 258], [88, 258], [84, 264]], '#e08a3c');
  // snowman: scarf colour + button count
  const sx = 392, sy = 528;
  g.E(sx, sy + 44, 52, 14, 'rgba(140,170,220,0.4)');
  g.C(sx, sy + 22, 36, '#ffffff'); g.C(sx, sy - 26, 26, '#ffffff'); g.C(sx, sy - 64, 19, '#ffffff');
  g.E(sx - 8, sy - 72, 6, 4, 'rgba(200,220,245,0.8)');
  g.C(sx - 7, sy - 68, 2.8, '#372a42'); g.C(sx + 7, sy - 68, 2.8, '#372a42');
  g.P([[sx, sy - 62], [sx + 26, sy - 58], [sx, sy - 55]], '#e8763c');
  g.c.strokeStyle = '#372a42'; g.c.lineWidth = 2.4; g.c.beginPath();
  g.c.arc(sx, sy - 56, 9, 0.3, Math.PI - 0.6); g.c.stroke();
  const scarf = alt('scarf') ? '#2e8b8b' : '#c73e54';
  g.R(sx - 20, sy - 48, 40, 11, scarf, 5);
  g.R(sx + 8, sy - 40, 12, 34, scarf, 4);
  g.L(sx + 8, sy - 12, sx + 20, sy - 12, 'rgba(0,0,0,0.25)', 3);
  const buttons = alt('buttons') ? 2 : 3;
  for (let i = 0; i < buttons; i++) g.C(sx, sy - 22 + i * 18, 3.6, '#372a42');
  g.L(sx - 24, sy - 32, sx - 58, sy - 58, '#7a5238', 5);
  g.L(sx - 48, sy - 50, sx - 62, sy - 52, '#7a5238', 3.5);
  g.L(sx + 24, sy - 32, sx + 56, sy - 48, '#7a5238', 5);
  g.L(sx + 46, sy - 44, sx + 58, sy - 62, '#7a5238', 3.5);
  // sled, colour differs
  const sled = alt('sled') ? '#2e6f8e' : '#c73e54';
  g.R(150, 552, 92, 10, sled, 4);
  for (let i = 0; i < 4; i++) g.R(156 + i * 22, 538, 14, 14, sled, 3);
  g.c.strokeStyle = '#8a6242'; g.c.lineWidth = 5; g.c.beginPath();
  g.c.moveTo(146, 574); g.c.lineTo(250, 574);
  g.c.quadraticCurveTo(268, 574, 264, 556); g.c.stroke();
  g.L(168, 562, 168, 574, '#8a6242', 5); g.L(224, 562, 224, 574, '#8a6242', 5);
  // footprints to the door
  const steps = alt('footprints') ? 7 : 4;
  for (let i = 0; i < steps; i++) {
    const fx = 330 - i * 4 + (i % 2 ? 13 : -13), fy = 486 + i * 15;
    g.E(fx, fy, 6, 10, 'rgba(150,180,225,0.55)', i % 2 ? 0.2 : -0.2);
  }
  // frozen pond
  g.E(496, 552, 74, 26, '#bcd8f2'); g.E(496, 552, 58, 19, '#cfe6f8');
  g.L(462, 546, 496, 556, 'rgba(255,255,255,0.8)', 2.5);
  g.L(496, 556, 528, 544, 'rgba(255,255,255,0.8)', 2.5);
  // falling snow
  const rs = rng(23);
  for (let i = 0; i < 60; i++) {
    const x0 = rs() * SCENE_W, y0 = rs() * SCENE_H, sp = 14 + rs() * 22;
    const y = (y0 + t * sp) % SCENE_H;
    const x = x0 + Math.sin(t * 0.8 + i) * 9;
    g.C(x, y, 1.6 + rs() * 1.8, 'rgba(255,255,255,0.8)');
  }
}

export const SCENES = [
  {
    id: 'lane', name: 'Lantern Lane', sub: 'Dusk on the old shopping street', par: 75,
    draw: drawLane,
    diffs: [
      { id: 'moon', x: 492, y: 82, r: 44, label: 'The moon is full, not crescent' },
      { id: 'bigstar', x: 96, y: 74, r: 34, label: 'A bright star has vanished' },
      { id: 'lantern', x: 290, y: 206, r: 38, label: 'One lantern turned teal' },
      { id: 'window', x: 238, y: 292, r: 40, label: 'A lit window went dark' },
      { id: 'sign', x: 196, y: 352, r: 42, label: 'The tea sign shows a star' },
      { id: 'smoke', x: 430, y: 150, r: 46, label: 'Fewer puffs of chimney smoke' },
      { id: 'awning', x: 364, y: 416, r: 46, label: 'The awning stripes swapped' },
      { id: 'catbell', x: 170, y: 440, r: 42, label: 'The cat lost its bell' },
      { id: 'flowers', x: 330, y: 500, r: 42, label: 'Fewer flowers in the pot' },
    ],
  },
  {
    id: 'harbor', name: 'Harbor Morning', sub: 'Sails, gulls and the lighthouse', par: 85,
    draw: drawHarbor,
    diffs: [
      { id: 'sunrays', x: 96, y: 88, r: 58, label: 'The sun lost its rays' },
      { id: 'cloud', x: 150, y: 168, r: 48, label: 'An extra cloud drifted in' },
      { id: 'gull', x: 492, y: 66, r: 40, label: 'One gull flew away' },
      { id: 'lighthouse', x: 512, y: 330, r: 44, label: 'A lighthouse stripe changed colour' },
      { id: 'sail', x: 168, y: 362, r: 44, label: 'The sail lost its stripe' },
      { id: 'flag', x: 160, y: 306, r: 36, label: 'The boat flag changed colour' },
      { id: 'boatname', x: 152, y: 410, r: 42, label: 'The boat was renamed' },
      { id: 'buoy', x: 348, y: 462, r: 40, label: 'The buoy changed colour' },
      { id: 'crate', x: 68, y: 480, r: 46, label: 'The crate mark became an anchor' },
    ],
  },
  {
    id: 'bookshop', name: 'The Cozy Bookshop', sub: 'Tea, lamplight, sleeping cat', par: 95,
    draw: drawBookshop,
    diffs: [
      { id: 'clock', x: 356, y: 96, r: 46, label: 'The clock tells a different time' },
      { id: 'book', x: 140, y: 176, r: 42, label: 'One book turned cream' },
      { id: 'winstar', x: 434, y: 120, r: 38, label: 'A star outside the window is gone' },
      { id: 'opensign', x: 470, y: 244, r: 46, label: 'The sign now says SHUT' },
      { id: 'lamp', x: 150, y: 330, r: 48, label: 'The lampshade changed colour' },
      { id: 'cateyes', x: 322, y: 456, r: 42, label: 'The cat opened its eyes' },
      { id: 'steam', x: 488, y: 430, r: 38, label: 'The tea stopped steaming' },
      { id: 'plant', x: 532, y: 452, r: 50, label: 'The plant lost some leaves' },
      { id: 'rug', x: 330, y: 548, r: 44, label: 'A rug diamond is missing' },
    ],
  },
  {
    id: 'garden', name: 'Garden Picnic', sub: 'Cake, a kite and one good dog', par: 90,
    draw: drawGarden,
    diffs: [
      { id: 'apple', x: 150, y: 196, r: 38, label: 'An apple is missing from the tree' },
      { id: 'kite', x: 384, y: 176, r: 48, label: 'The kite tail lost two bows' },
      { id: 'cloud', x: 452, y: 176, r: 48, label: 'A small cloud vanished' },
      { id: 'butterfly', x: 268, y: 300, r: 42, label: 'A butterfly changed colour' },
      { id: 'basket', x: 282, y: 492, r: 48, label: 'The picnic basket is shut' },
      { id: 'cake', x: 392, y: 486, r: 46, label: 'Two cherries are missing' },
      { id: 'dogspot', x: 120, y: 522, r: 46, label: 'The dog lost its spot' },
      { id: 'sunflower', x: 512, y: 452, r: 48, label: 'The sunflower turned pink' },
    ],
  },
  {
    id: 'market', name: 'Night Market', sub: 'Candy jars and paper lanterns', par: 105,
    draw: drawMarket,
    diffs: [
      { id: 'bunting', x: 290, y: 138, r: 42, label: 'One bunting flag changed colour' },
      { id: 'bulb', x: 381, y: 264, r: 36, label: 'A string bulb went out' },
      { id: 'jar', x: 130, y: 386, r: 40, label: 'A candy jar changed flavour' },
      { id: 'awning', x: 290, y: 312, r: 52, label: 'The middle awning changed colour' },
      { id: 'sign', x: 290, y: 367, r: 40, label: 'The fruit sign shows a star' },
      { id: 'fruit', x: 242, y: 420, r: 46, label: 'Two oranges are missing' },
      { id: 'lanternshape', x: 478, y: 372, r: 42, label: 'A round lantern turned square' },
      { id: 'umbrella', x: 552, y: 492, r: 48, label: 'The umbrella changed colour' },
      { id: 'cateyes', x: 148, y: 492, r: 42, label: 'The market cat woke up' },
    ],
  },
  {
    id: 'snow', name: 'Snowy Cabin', sub: 'Aurora, an owl and a snowman', par: 115,
    draw: drawSnow,
    diffs: [
      { id: 'moon', x: 508, y: 84, r: 44, label: 'The moon is full, not crescent' },
      { id: 'owl', x: 84, y: 252, r: 42, label: 'The owl closed its eyes' },
      { id: 'treestar', x: 140, y: 346, r: 40, label: 'The tree-top star is gone' },
      { id: 'smoke', x: 420, y: 196, r: 48, label: 'Fewer puffs of chimney smoke' },
      { id: 'icicle', x: 402, y: 348, r: 54, label: 'Some icicles melted away' },
      { id: 'curtain', x: 292, y: 398, r: 44, label: 'The curtains were drawn' },
      { id: 'scarf', x: 392, y: 486, r: 44, label: 'The snowman swapped scarves' },
      { id: 'buttons', x: 392, y: 524, r: 40, label: 'A snowman button is missing' },
      { id: 'sled', x: 196, y: 552, r: 50, label: 'The sled changed colour' },
      { id: 'footprints', x: 330, y: 532, r: 50, label: 'Extra footprints in the snow' },
    ],
  },
];

export function drawScene(ctx, scene, altered, t) {
  const g = makeG(ctx);
  scene.draw(g, (id) => altered && scene.diffs.some((d) => d.id === id), t);
}

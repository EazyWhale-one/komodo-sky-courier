// Komodo Sky Courier — world simulation.
// A sunset courier run over a Flores-like archipelago: thread twelve
// glowing mail rings, dodge volcanic peaks and storm cells, keep the
// little red seaplane in one piece, and beat the dusk timer.

export const RING_GOAL = 12;
export const RUN_SECONDS = 78;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed = 7) {
  const rand = mulberry(seed * 7919 + 13);
  const rings = [];
  for (let i = 0; i < RING_GOAL + 4; i++) {
    rings.push({
      kind: 'ring',
      z: 1100 + i * 1480,
      x: Math.sin(i * 1.7 + seed) * 0.55 + (rand() - 0.5) * 0.25,
      y: 0.38 + Math.cos(i * 1.3) * 0.22 + (rand() - 0.5) * 0.12,
      r: 0.34,
      taken: false,
      missed: false,
      id: i,
    });
  }
  const hazards = [];
  for (let i = 0; i < 26; i++) {
    const kinds = ['peak', 'storm', 'birds'];
    hazards.push({
      kind: kinds[i % 3],
      z: 1700 + i * 760 + rand() * 300,
      x: (rand() - 0.5) * 1.7,
      y: 0.25 + rand() * 0.55,
      r: 0.3 + rand() * 0.14,
      hit: false,
      wobble: rand() * Math.PI * 2,
    });
  }
  const stars = [];
  for (let i = 0; i < 40; i++) {
    stars.push({
      kind: 'star',
      z: 700 + i * 520 + rand() * 220,
      x: (rand() - 0.5) * 1.5,
      y: 0.2 + rand() * 0.6,
      r: 0.16,
      taken: false,
      spin: rand() * Math.PI * 2,
    });
  }
  return {
    seed,
    phase: 'title', // title | flying | won | lost
    time: 0,
    left: RUN_SECONDS,
    distance: 0,
    score: 0,
    ringsHit: 0,
    starsHit: 0,
    combo: 0,
    bestCombo: 0,
    hull: 100,
    message: '',
    messageT: 0,
    shake: 0,
    flash: 0,
    wind: 0,
    windT: 6,
    plane: {
      x: 0, y: 0.46, vx: 0, vy: 0,
      bank: 0, pitch: 0,
      throttle: 0.62, speed: 148, heading: 128,
      altitude: 1240, prop: 0, boost: false,
    },
    rings, hazards, stars,
    particles: [],
    events: [],
  };
}

function burst(w, x, y, color, n = 22, power = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (30 + Math.random() * 150) * power;
    w.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
      life: 0.9, max: 0.9, color, size: 2 + Math.random() * 4,
    });
  }
}

function say(w, text) { w.message = text; w.messageT = 2.4; }

export function startRun(w) {
  const fresh = createWorld(w.seed);
  Object.assign(w, fresh, { phase: 'flying' });
  say(w, 'Thread the mail rings before dusk!');
}

export function nextRing(w) {
  return w.rings.find((r) => !r.taken && !r.missed && r.z > -60) || null;
}

// input: {left,right,up,down,throttleUp,throttleDown,boost,pointerX,pointerY,pointerOn}
export function step(w, input, dt) {
  w.time += dt;
  w.events.length = 0;
  if (w.messageT > 0) w.messageT -= dt;
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 2.2);
  if (w.flash > 0) w.flash = Math.max(0, w.flash - dt * 2.6);
  for (const p of w.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt;
  }
  w.particles = w.particles.filter((p) => p.life > 0);

  const pl = w.plane;
  pl.prop += dt * (18 + pl.throttle * 46);
  if (w.phase !== 'flying') {
    // Gentle idle bob behind title / end panels.
    pl.y = 0.46 + Math.sin(w.time * 1.4) * 0.015;
    pl.bank = Math.sin(w.time * 0.9) * 0.08;
    w.distance += dt * 26;
    return;
  }

  w.left -= dt;
  if (w.left <= 0) {
    w.left = 0; w.phase = 'lost';
    w.events.push('timeout');
    say(w, 'Dusk fell on the mail run.');
    return;
  }

  // Wind gusts arrive in telegraphed pushes.
  w.windT -= dt;
  if (w.windT <= 0) {
    w.windT = 7 + Math.random() * 5;
    w.wind = (Math.random() - 0.5) * 0.55;
    if (Math.abs(w.wind) > 0.22) {
      say(w, w.wind > 0 ? 'Crosswind pushing right!' : 'Crosswind pushing left!');
      w.events.push('wind');
    }
  }
  w.wind *= Math.pow(0.55, dt);

  if (input.throttleUp) pl.throttle = Math.min(1, pl.throttle + dt * 0.55);
  if (input.throttleDown) pl.throttle = Math.max(0.18, pl.throttle - dt * 0.55);
  pl.boost = !!input.boost;
  const targetSpeed = 92 + pl.throttle * 128 + (pl.boost ? 52 : 0);
  pl.speed += (targetSpeed - pl.speed) * Math.min(1, dt * 1.7);
  pl.altitude = Math.round(420 + pl.y * 1750);

  let ax = 0, ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay += 1;
  if (input.down) ay -= 1;
  if (input.pointerOn) {
    ax += Math.max(-1, Math.min(1, (input.pointerX - pl.x) * 2.4));
    ay += Math.max(-1, Math.min(1, (input.pointerY - pl.y) * 2.4));
  }
  pl.vx += (ax * 1.55 + w.wind) * dt;
  pl.vy += ay * 1.35 * dt;
  pl.vx *= Math.pow(0.12, dt);
  pl.vy *= Math.pow(0.12, dt);
  pl.x = Math.max(-1.05, Math.min(1.05, pl.x + pl.vx * dt));
  pl.y = Math.max(0.06, Math.min(0.94, pl.y + pl.vy * dt));
  if (pl.x <= -1.05 || pl.x >= 1.05) pl.vx = 0;
  pl.bank += ((Math.max(-1, Math.min(1, pl.vx * 1.5)) * 0.85) - pl.bank) * Math.min(1, dt * 7);
  pl.pitch += ((Math.max(-1, Math.min(1, pl.vy * 1.4)) * 0.5) - pl.pitch) * Math.min(1, dt * 7);
  pl.heading = (128 + pl.x * 42 + pl.bank * 26 + 360) % 360;

  if (pl.y <= 0.075 && pl.vy < -0.25) {
    w.hull -= 34; w.shake = 1; w.flash = 0.8;
    pl.y = 0.16; pl.vy = 0.55;
    say(w, 'You clipped the waves!');
    w.events.push('crash');
    if (w.hull <= 0) { w.hull = 0; w.phase = 'lost'; w.events.push('down'); return; }
  }

  const dz = pl.speed * dt * 2.05;
  w.distance += dz;
  w.score += Math.round(dt * pl.speed * 0.06);

  const screen = { x: 640 + pl.x * 330, y: 470 - pl.y * 300 };
  const check = (e, onCross) => {
    const before = e.z;
    e.z -= dz;
    if (before > 0 && e.z <= 0) onCross(e);
  };

  for (const r of w.rings) {
    if (r.taken || r.missed) { r.z -= dz; continue; }
    check(r, () => {
      const d = Math.hypot(r.x - pl.x, (r.y - pl.y) * 1.25);
      if (d < r.r) {
        r.taken = true; w.ringsHit++; w.combo++;
        w.bestCombo = Math.max(w.bestCombo, w.combo);
        const perfect = d < 0.11;
        const gained = perfect ? 650 : 400;
        w.score += gained + w.combo * 40;
        w.left = Math.min(RUN_SECONDS, w.left + 3);
        say(w, perfect ? `Dead centre! +${gained} · +3s` : `Ring ${w.ringsHit}/${RING_GOAL} · +${gained} · +3s`);
        burst(w, screen.x, screen.y - 30, perfect ? '#ffe066' : '#7bf1d3', perfect ? 36 : 24);
        w.events.push(perfect ? 'perfect' : 'ring');
        if (w.ringsHit >= RING_GOAL) {
          w.phase = 'won';
          w.score += Math.round(w.left) * 25 + Math.round(w.hull) * 12;
          w.events.push('win');
        }
      } else {
        r.missed = true; w.combo = 0;
        say(w, 'Ring missed — the next one counts!');
        w.events.push('miss');
      }
    });
  }

  for (const s of w.stars) {
    if (s.taken) { s.z -= dz; continue; }
    s.spin += dt * 3;
    check(s, () => {
      if (Math.hypot(s.x - pl.x, (s.y - pl.y) * 1.25) < 0.24) {
        s.taken = true; w.starsHit++; w.score += 150;
        burst(w, screen.x, screen.y - 40, '#ffd166', 14, 0.7);
        w.events.push('star');
      }
    });
  }

  for (const h of w.hazards) {
    if (h.hit) { h.z -= dz; continue; }
    h.wobble += dt * 2;
    check(h, () => {
      const hy = h.kind === 'peak' ? Math.min(h.y, 0.34) : h.y;
      const d = Math.hypot(h.x - pl.x, (hy - pl.y) * 1.25);
      if (d < h.r * 0.72) {
        h.hit = true;
        const dmg = h.kind === 'peak' ? 30 : h.kind === 'storm' ? 20 : 13;
        w.hull -= dmg; w.combo = 0; w.shake = 1; w.flash = 0.9;
        say(w, h.kind === 'peak' ? 'Volcanic peak grazed!' :
          h.kind === 'storm' ? 'Storm cell hammered the wings!' : 'Bird strike!');
        burst(w, screen.x, screen.y - 20, '#ff6b5e', 30, 1.1);
        w.events.push('crash');
        if (w.hull <= 0) { w.hull = 0; w.phase = 'lost'; w.events.push('down'); }
      } else if (d < h.r * 1.25) {
        w.score += 120;
        say(w, 'Near miss +120');
        w.events.push('near');
      }
    });
  }

  // Exhaust puffs trail behind the courier.
  if (Math.random() < 0.75) {
    w.particles.push({
      x: screen.x + (Math.random() - 0.5) * 26, y: screen.y + 52,
      vx: -pl.vx * 40, vy: 66 + Math.random() * 30,
      life: 0.55, max: 0.55,
      color: pl.boost ? 'rgba(255,170,80,0.85)' : 'rgba(255,255,255,0.5)',
      size: 3 + Math.random() * 5,
    });
  }
}

// Canvas renderer: sunset archipelago, chase-view seaplane, lit HUD.
import { RING_GOAL, nextRing } from './world.js';

export const W = 1280;
export const H = 720;
const HORIZON = 408;

function project(w, e) {
  const z = Math.max(24, e.z);
  const s = 620 / z;
  return {
    x: W / 2 + (e.x - w.plane.x * 0.72) * 560 * s,
    y: HORIZON - (e.y - 0.34) * 620 * s,
    s,
  };
}

function ridge(ctx, base, amp, color, offset, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, HORIZON + 6);
  for (let x = -40; x <= W + 40; x += 36) {
    const n = Math.sin((x + offset) * 0.011 + seed) * 0.55
      + Math.sin((x + offset) * 0.027 + seed * 2.1) * 0.3
      + Math.sin((x + offset) * 0.061 + seed * 4.7) * 0.15;
    ctx.lineTo(x, base - Math.abs(n) * amp);
  }
  ctx.lineTo(W + 40, HORIZON + 6);
  ctx.closePath();
  ctx.fill();
}

function drawSky(ctx, w) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 90);
  g.addColorStop(0, '#2b3a7d');
  g.addColorStop(0.38, '#7a4a9e');
  g.addColorStop(0.68, '#e86a92');
  g.addColorStop(0.92, '#ffb36b');
  g.addColorStop(1, '#ffd98a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 2);

  // Stars fading in up high.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173.3 + 41) % W;
    const y = (i * 97.7) % 190;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(w.time * 1.6 + i));
    ctx.globalAlpha = tw * (1 - y / 230);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Low sun with a halo, drifting slightly against the heading.
  const sunX = W / 2 - w.plane.x * 90;
  const halo = ctx.createRadialGradient(sunX, HORIZON - 58, 8, sunX, HORIZON - 58, 250);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(0.25, 'rgba(255,180,100,0.5)');
  halo.addColorStop(1, 'rgba(255,150,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, HORIZON - 320, 520, 330);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, HORIZON - 58, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(232,106,146,0.55)';
  ctx.fillRect(sunX - 44, HORIZON - 72, 88, 5);
  ctx.fillRect(sunX - 44, HORIZON - 56, 88, 7);

  // Layered island ridges and two smoking volcanoes.
  ridge(ctx, HORIZON - 6, 118, 'rgba(74,52,110,0.72)', w.distance * 0.012 + w.plane.x * 60, 3.1);
  ridge(ctx, HORIZON + 2, 82, 'rgba(52,64,92,0.9)', w.distance * 0.03 + w.plane.x * 130, 7.7);
  for (const v of [{ x: 238, h: 168 }, { x: 1052, h: 132 }]) {
    const vx = v.x - w.plane.x * 170;
    ctx.fillStyle = '#33415e';
    ctx.beginPath();
    ctx.moveTo(vx - 150, HORIZON + 4);
    ctx.lineTo(vx - 18, HORIZON - v.h);
    ctx.lineTo(vx + 20, HORIZON - v.h);
    ctx.lineTo(vx + 158, HORIZON + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,140,80,0.9)';
    ctx.beginPath(); ctx.ellipse(vx + 1, HORIZON - v.h + 3, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(240,240,245,0.5)';
    for (let i = 0; i < 5; i++) {
      const t = (w.time * 0.14 + i / 5) % 1;
      ctx.beginPath();
      ctx.ellipse(vx + 4 + t * 66, HORIZON - v.h - 12 - t * 74, 12 + t * 30, 7 + t * 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Drifting cloud banks.
  for (let i = 0; i < 9; i++) {
    const speed = 4 + i * 1.7;
    const cx = ((i * 311 + w.time * speed - w.distance * 0.02) % (W + 360)) - 180;
    const cy = 66 + (i % 4) * 58 + Math.sin(w.time * 0.5 + i) * 5;
    const s = 0.65 + (i % 3) * 0.34;
    ctx.fillStyle = i % 2 ? 'rgba(255,205,190,0.5)' : 'rgba(255,225,205,0.62)';
    for (const [dx, dy, r] of [[0, 0, 44], [42, 6, 34], [-44, 8, 32], [8, -16, 30]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSea(ctx, w) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, '#f7a56b');
  g.addColorStop(0.14, '#c65d7b');
  g.addColorStop(0.42, '#4a5d8f');
  g.addColorStop(1, '#1d3557');
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun glitter path.
  const sunX = W / 2 - w.plane.x * 90;
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const y = HORIZON + 8 + t * t * (H - HORIZON - 18);
    const spread = 26 + t * 250;
    const x = sunX + Math.sin(i * 12.9 + w.time * 2.4) * spread * 0.62;
    ctx.fillStyle = `rgba(255,${190 + Math.floor(t * 40)},120,${0.75 - t * 0.4})`;
    ctx.fillRect(x - (8 + t * 44) / 2, y, 8 + t * 44, 2.4 + t * 2.4);
  }

  // Perspective swell lines rushing underneath.
  ctx.strokeStyle = 'rgba(190,225,255,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 13; i++) {
    const t = ((i / 13) + (w.distance * 0.0016) % (1 / 13)) % 1;
    const y = HORIZON + 10 + t * t * (H - HORIZON);
    ctx.beginPath();
    for (let x = 0; x <= W; x += 64) {
      const yy = y + Math.sin(x * 0.02 + w.time * 2 + i * 2) * (1 + t * 4);
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Green islets sliding past below.
  for (let i = 0; i < 7; i++) {
    const cycle = 2600;
    const z = cycle - ((w.distance * 1.9 + i * 390) % cycle);
    const s = 620 / Math.max(90, z);
    const side = i % 2 ? 1 : -1;
    const x = W / 2 + side * (330 + (i * 67) % 260) * s - w.plane.x * 120 * s;
    const y = HORIZON + 26 + (1 - z / cycle) * 250;
    if (y > H + 60) continue;
    ctx.fillStyle = '#2e6f5e';
    ctx.beginPath(); ctx.ellipse(x, y, 150 * s, 30 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f9d74';
    ctx.beginPath(); ctx.ellipse(x - 18 * s, y - 9 * s, 104 * s, 22 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4e3b2';
    ctx.beginPath(); ctx.ellipse(x, y + 15 * s, 154 * s, 10 * s, 0, 0, Math.PI); ctx.fill();
    // Palm silhouettes.
    ctx.strokeStyle = '#173f33'; ctx.lineWidth = Math.max(1.4, 4 * s);
    for (let p = -1; p <= 1; p++) {
      const px = x + p * 52 * s, py = y - 14 * s;
      ctx.beginPath(); ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + 8 * s, py - 30 * s, px + 16 * s, py - 44 * s); ctx.stroke();
      for (let f = 0; f < 5; f++) {
        const a = -0.4 - f * 0.55;
        ctx.beginPath(); ctx.moveTo(px + 16 * s, py - 44 * s);
        ctx.lineTo(px + 16 * s + Math.cos(a) * 30 * s, py - 44 * s + Math.sin(a) * 20 * s + 8 * s);
        ctx.stroke();
      }
    }
  }

  // The home runway on a sand spit, far ahead to starboard.
  const rx = W / 2 + 430 - w.plane.x * 130;
  ctx.save();
  ctx.translate(rx, HORIZON + 92);
  ctx.transform(1, 0.1, -0.55, 0.32, 0, 0);
  ctx.fillStyle = '#e8d8a8'; ctx.fillRect(-150, -34, 300, 68);
  ctx.fillStyle = '#3c4450'; ctx.fillRect(-138, -17, 276, 34);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 7; i++) ctx.fillRect(-122 + i * 38, -2.5, 20, 5);
  ctx.fillStyle = '#ffdf6b';
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(-132 + i * 38, -24, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(-132 + i * 38, 24, 3.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawRing(ctx, w, r, isNext) {
  if (r.z < -40 || r.z > 5200) return;
  const p = project(w, r);
  const rad = Math.max(7, 190 * p.s);
  const pulse = 1 + Math.sin(w.time * 5 + r.id) * 0.045;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1, 0.92);
  const glow = ctx.createRadialGradient(0, 0, rad * 0.6, 0, 0, rad * 1.45);
  glow.addColorStop(0, 'rgba(123,241,211,0)');
  glow.addColorStop(0.78, isNext ? 'rgba(123,241,211,0.4)' : 'rgba(123,241,211,0.16)');
  glow.addColorStop(1, 'rgba(123,241,211,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, rad * 1.45 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(3, rad * 0.13);
  ctx.strokeStyle = r.taken ? 'rgba(255,224,102,0.9)' : isNext ? '#7bf1d3' : 'rgba(160,230,255,0.75)';
  ctx.shadowColor = isNext ? '#2ee6a8' : 'transparent';
  ctx.shadowBlur = isNext ? 24 : 0;
  ctx.beginPath(); ctx.arc(0, 0, rad * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1.6, rad * 0.045);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(0, 0, rad * 0.84 * pulse, 0, Math.PI * 2); ctx.stroke();
  // Orbiting mail-light beads.
  for (let i = 0; i < 8; i++) {
    const a = w.time * 2.2 + (i / 8) * Math.PI * 2;
    ctx.fillStyle = i % 2 ? '#ffe066' : '#ffffff';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rad * pulse, Math.sin(a) * rad * pulse, Math.max(2, rad * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }
  if (isNext && rad > 34) {
    ctx.fillStyle = 'rgba(8,30,40,0.72)';
    const label = `RING ${w.ringsHit + 1}`;
    ctx.font = `700 ${Math.max(13, rad * 0.2)}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    ctx.beginPath(); ctx.roundRect(-tw / 2 - 10, -rad - 38, tw + 20, 27, 13); ctx.fill();
    ctx.fillStyle = '#b8ffe9'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -rad - 24);
  }
  ctx.restore();
}

function drawHazard(ctx, w, h) {
  if (h.z < -30 || h.z > 4800) return;
  const p = project(w, h);
  const s = p.s;
  ctx.save(); ctx.translate(p.x, p.y);
  if (h.kind === 'peak') {
    const baseY = HORIZON - p.y + 130 * s;
    ctx.fillStyle = '#2f3d5c';
    ctx.beginPath();
    ctx.moveTo(-190 * s, baseY);
    ctx.lineTo(-24 * s, -120 * s);
    ctx.lineTo(26 * s, -120 * s);
    ctx.lineTo(196 * s, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#47617f';
    ctx.beginPath();
    ctx.moveTo(-24 * s, -120 * s); ctx.lineTo(26 * s, -120 * s);
    ctx.lineTo(90 * s, baseY); ctx.lineTo(8 * s, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff8c50';
    ctx.beginPath(); ctx.ellipse(1 * s, -118 * s, 25 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,120,0.85)';
    ctx.beginPath();
    ctx.moveTo(-4 * s, -112 * s); ctx.lineTo(8 * s, -112 * s);
    ctx.lineTo(26 * s, 30 * s); ctx.lineTo(10 * s, 34 * s);
    ctx.closePath(); ctx.fill();
  } else if (h.kind === 'storm') {
    const r = 150 * s;
    for (const [dx, dy, rr, c] of [
      [0, 0, 1, 'rgba(52,58,86,0.94)'], [-0.62, 0.16, 0.72, 'rgba(66,72,104,0.94)'],
      [0.64, 0.14, 0.76, 'rgba(44,50,78,0.94)'], [0.05, -0.34, 0.7, 'rgba(82,88,122,0.94)'],
    ]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(dx * r, dy * r, rr * r * 1.25, rr * r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Rain streaks and a flickering bolt.
    ctx.strokeStyle = 'rgba(170,205,255,0.55)'; ctx.lineWidth = Math.max(1.2, 3 * s);
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.22, r * 0.42);
      ctx.lineTo(i * r * 0.22 - r * 0.14, r * 0.95);
      ctx.stroke();
    }
    if (Math.sin(w.time * 9 + h.wobble * 7) > 0.55) {
      ctx.fillStyle = '#ffe95e';
      ctx.shadowColor = '#ffe95e'; ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.moveTo(6 * s, 52 * s); ctx.lineTo(-30 * s, 138 * s); ctx.lineTo(-2 * s, 138 * s);
      ctx.lineTo(-38 * s, 232 * s); ctx.lineTo(38 * s, 112 * s); ctx.lineTo(8 * s, 112 * s);
      ctx.lineTo(42 * s, 52 * s); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
    }
  } else {
    // A wheeling flock of frigatebirds.
    ctx.strokeStyle = '#1d2438';
    ctx.lineWidth = Math.max(2, 6 * s);
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const bx = ((i % 4) - 1.5) * 74 * s + Math.sin(w.time * 2 + i) * 9 * s;
      const by = (Math.floor(i / 4) - 0.4) * 58 * s + Math.cos(w.time * 2.6 + i * 1.7) * 10 * s;
      const flap = Math.sin(w.time * 11 + i * 1.9) * 20 * s;
      ctx.beginPath();
      ctx.moveTo(bx - 34 * s, by - flap);
      ctx.quadraticCurveTo(bx - 10 * s, by + 8 * s, bx, by);
      ctx.quadraticCurveTo(bx + 12 * s, by + 8 * s, bx + 36 * s, by - flap);
      ctx.stroke();
      ctx.fillStyle = '#1d2438';
      ctx.beginPath(); ctx.ellipse(bx, by + 3 * s, 13 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawStar(ctx, w, s) {
  if (s.taken || s.z < -20 || s.z > 4200) return;
  const p = project(w, s);
  const r = Math.max(4, 52 * p.s);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(s.spin);
  ctx.fillStyle = '#ffd166';
  ctx.shadowColor = '#ffb703'; ctx.shadowBlur = 16;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPlane(ctx, w) {
  const pl = w.plane;
  const x = W / 2 + pl.x * 330;
  const y = 470 - pl.y * 300 + Math.sin(w.time * 7) * 2;
  // Soft shadow on the water.
  ctx.fillStyle = 'rgba(10,20,40,0.3)';
  ctx.beginPath();
  ctx.ellipse(x + 26, Math.min(H - 42, y + 238), 118, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pl.bank * 0.62);
  ctx.scale(1, 1 - Math.abs(pl.pitch) * 0.1);
  const bob = Math.sin(w.time * 9) * 1.6;
  ctx.translate(0, bob);

  // Tailplane and fin, behind the fuselage.
  ctx.fillStyle = '#b8323f';
  ctx.beginPath();
  ctx.moveTo(-16, 58); ctx.lineTo(-104, 92); ctx.lineTo(-92, 108); ctx.lineTo(-8, 82);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, 58); ctx.lineTo(104, 92); ctx.lineTo(92, 108); ctx.lineTo(8, 82);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e84855';
  ctx.beginPath();
  ctx.moveTo(-7, 44); ctx.lineTo(0, -2); ctx.lineTo(15, 40); ctx.lineTo(8, 66); ctx.lineTo(-8, 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(3, 26, 8, 0, Math.PI * 2); ctx.fill();

  // Main wings with cream tips and aileron lines.
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(0, 0, side * 252, 0);
    grad.addColorStop(0, '#d63a47');
    grad.addColorStop(0.72, '#e84855');
    grad.addColorStop(1, '#f6e7c8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 26, -6);
    ctx.lineTo(side * 248, 34 + pl.bank * side * -10);
    ctx.quadraticCurveTo(side * 262, 40, side * 252, 56);
    ctx.lineTo(side * 34, 44);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,20,30,0.45)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * 150, 22); ctx.lineTo(side * 158, 50);
    ctx.moveTo(side * 205, 30); ctx.lineTo(side * 212, 54);
    ctx.stroke();
    // Wing struts down to the floats.
    ctx.strokeStyle = '#7c2430'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(side * 92, 38); ctx.lineTo(side * 58, 104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 140, 42); ctx.lineTo(side * 62, 104); ctx.stroke();
  }

  // Fuselage: a plump courier body seen from behind-above.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#a92c39');
  body.addColorStop(0.32, '#e84855');
  body.addColorStop(0.55, '#ff7a6b');
  body.addColorStop(1, '#b8323f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -92);
  ctx.bezierCurveTo(40, -88, 50, -34, 44, 26);
  ctx.bezierCurveTo(40, 76, 22, 104, 0, 108);
  ctx.bezierCurveTo(-22, 104, -40, 76, -44, 26);
  ctx.bezierCurveTo(-50, -34, -40, -88, 0, -92);
  ctx.closePath(); ctx.fill();
  // Cream cheatline and mail satchel stripes.
  ctx.fillStyle = '#f6e7c8';
  ctx.beginPath(); ctx.ellipse(0, 52, 39, 13, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-34, 62, 68, 7);

  // Canopy glass with a sunset reflection.
  const glass = ctx.createLinearGradient(-26, -70, 26, -6);
  glass.addColorStop(0, '#bfe9ff');
  glass.addColorStop(0.45, '#4a7fb5');
  glass.addColorStop(1, '#22355e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.bezierCurveTo(27, -74, 33, -38, 27, -8);
  ctx.bezierCurveTo(14, 4, -14, 4, -27, -8);
  ctx.bezierCurveTo(-33, -38, -27, -74, 0, -78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,150,0.75)';
  ctx.beginPath(); ctx.ellipse(-11, -52, 7, 19, 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,55,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(0, 0); ctx.stroke();

  // Propeller blur disc at the nose (top of frame) plus spinner.
  ctx.save();
  ctx.translate(0, -94);
  ctx.fillStyle = 'rgba(230,240,255,0.2)';
  ctx.beginPath(); ctx.ellipse(0, 0, 86, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(pl.prop) * 0.16);
  ctx.fillStyle = 'rgba(40,44,60,0.78)';
  ctx.beginPath(); ctx.ellipse(-58, 0, 56, 8.5, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(58, 0, 56, 8.5, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Seaplane floats.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#f2e4c4';
    ctx.beginPath();
    ctx.moveTo(side * 34, 96);
    ctx.lineTo(side * 88, 104);
    ctx.quadraticCurveTo(side * 104, 108, side * 98, 120);
    ctx.lineTo(side * 42, 124);
    ctx.quadraticCurveTo(side * 28, 112, side * 34, 96);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d63a47';
    ctx.fillRect(side > 0 ? 42 : -96, 116, 54, 6);
  }

  // Blinking navigation lights: red port, green starboard, white tail.
  const blink = Math.sin(w.time * 6) > 0.25;
  const lights = [[-254, 46, '#ff4757'], [254, 46, '#2ee6a8'], [0, 106, '#ffffff']];
  for (const [lx, ly, c] of lights) {
    ctx.fillStyle = c;
    ctx.shadowColor = c; ctx.shadowBlur = blink ? 22 : 6;
    ctx.beginPath(); ctx.arc(lx, ly, blink ? 7 : 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
  return { x, y };
}

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(10,22,42,0.72)';
  ctx.strokeStyle = 'rgba(150,220,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}

function gauge(ctx, cx, cy, r, frac, label, value, unit, color) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(8,18,36,0.88)';
  ctx.strokeStyle = 'rgba(170,225,255,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
    ctx.strokeStyle = i % 5 === 0 ? '#ffe9b0' : 'rgba(200,230,255,0.6)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
    ctx.lineTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const a = Math.PI * 0.78 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.44;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(a) * (r - 14), Math.sin(a) * (r - 14)); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(value, 0, r * 0.52);
  ctx.fillStyle = '#9fd4ff'; ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.fillText(`${label} ${unit}`, 0, r * 0.52 + 15);
  ctx.restore();
}

function drawHud(ctx, w, muted) {
  const pl = w.plane;
  // Compass tape across the top.
  panel(ctx, W / 2 - 235, 16, 470, 52, 14);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(W / 2 - 235, 16, 470, 52, 14); ctx.clip();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let d = -60; d <= 60; d += 15) {
    const heading = ((Math.round(pl.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = W / 2 + (d - (pl.heading % 15)) * 3.6;
    const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    ctx.fillStyle = names[heading] ? '#ffd166' : '#cfe9ff';
    ctx.font = names[heading] ? '800 17px system-ui, sans-serif' : '600 13px system-ui, sans-serif';
    ctx.fillText(names[heading] || String(heading).padStart(3, '0'), x, 36);
    ctx.fillRect(x - 1, 52, 2, 8);
  }
  ctx.restore();
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 14); ctx.lineTo(W / 2 + 8, 14); ctx.lineTo(W / 2, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`HDG ${String(Math.round(pl.heading)).padStart(3, '0')}°`, W / 2, 60);

  // Score / rings / timer, top corners.
  panel(ctx, 18, 16, 218, 86);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fd4ff'; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('SCORE', 36, 40);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillText(w.score.toLocaleString('en-US'), 36, 74);
  ctx.fillStyle = '#7bf1d3'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(`◎ RINGS ${w.ringsHit}/${RING_GOAL}`, 132, 40);
  if (w.combo > 1) {
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`COMBO ×${w.combo}`, 132, 62);
  }

  panel(ctx, W - 236, 16, 218, 86);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fd4ff'; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('DUSK IN', W - 36, 40);
  ctx.fillStyle = w.left < 18 ? '#ff6b5e' : '#ffffff';
  ctx.font = '900 32px system-ui, sans-serif';
  const mm = Math.floor(w.left / 60), ss = Math.floor(w.left % 60);
  ctx.fillText(`${mm}:${String(ss).padStart(2, '0')}`, W - 36, 74);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`★ ${w.starsHit}`, W - 218, 40);

  // Lit instruments: altitude left, airspeed right.
  gauge(ctx, 92, H - 108, 66, pl.altitude / 2300, 'ALT', String(pl.altitude), 'm', '#7bf1d3');
  gauge(ctx, W - 92, H - 108, 66, pl.speed / 300, 'SPEED', String(Math.round(pl.speed)), 'km/h', '#ffb36b');

  // Throttle and hull bars along the bottom.
  panel(ctx, W / 2 - 250, H - 58, 500, 44, 14);
  ctx.textAlign = 'left'; ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = '#9fd4ff'; ctx.fillText('THROTTLE', W / 2 - 232, H - 40);
  ctx.fillText('HULL', W / 2 + 28, H - 40);
  const bar = (x, frac, color) => {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(x, H - 34, 196, 12, 6); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, H - 34, 196 * Math.max(0, Math.min(1, frac)), 12, 6); ctx.fill();
  };
  bar(W / 2 - 232, pl.throttle, pl.boost ? '#ff9f43' : '#ffd166');
  bar(W / 2 + 28, w.hull / 100, w.hull > 45 ? '#2ee6a8' : w.hull > 22 ? '#ffd166' : '#ff6b5e');
  ctx.fillStyle = '#ffffff'; ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(pl.throttle * 100)}%${pl.boost ? ' BOOST' : ''}`, W / 2 - 36, H - 40);
  ctx.fillText(`${Math.round(w.hull)}%`, W / 2 + 224, H - 40);

  if (muted) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('MUTED (M)', W - 24, 126);
  }

  // Arrow toward the next ring when it is off-centre.
  const ring = nextRing(w);
  if (ring && w.phase === 'flying') {
    const dx = ring.x - pl.x, dy = ring.y - pl.y;
    if (Math.hypot(dx, dy) > 0.3) {
      const a = Math.atan2(-dy, dx);
      const ax = W / 2 + Math.cos(a) * 300;
      const ay = 330 + Math.sin(a) * 190;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
      ctx.fillStyle = 'rgba(123,241,211,0.92)';
      ctx.shadowColor = '#2ee6a8'; ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(24, 0); ctx.lineTo(-14, -13); ctx.lineTo(-6, 0); ctx.lineTo(-14, 13);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  if (w.messageT > 0 && w.message) {
    ctx.font = '800 25px system-ui, sans-serif';
    const tw = ctx.measureText(w.message).width;
    panel(ctx, W / 2 - tw / 2 - 22, 92, tw + 44, 46, 23);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(w.message, W / 2, 116);
    ctx.textBaseline = 'alphabetic';
  }
}

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(16,20,48,0.34)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('✉  THE DUSK MAIL RUN  ✉', W / 2, 118);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('KOMODO SKY COURIER', W / 2, 196);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#ffe3b3';
  ctx.font = '700 27px system-ui, sans-serif';
  ctx.fillText('Rimba Air Run — thread 12 mail rings before dark', W / 2, 240);

  panel(ctx, W / 2 - 330, 512, 660, 148, 20);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('← → ↑ ↓ or mouse — steer      W / S — throttle      SPACE — boost', W / 2, 552);
  ctx.fillStyle = '#bfe3ff'; ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Dodge volcanoes, storm cells and frigatebirds. Rings add time.', W / 2, 584);
  const pulse = 0.72 + Math.sin(w.time * 4.4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7bf1d3'; ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', W / 2, 630);
  ctx.globalAlpha = 1;
}

function drawEnd(ctx, w) {
  ctx.fillStyle = w.phase === 'won' ? 'rgba(14,42,40,0.45)' : 'rgba(42,16,30,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 150, 660, 400, 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = w.phase === 'won' ? '#7bf1d3' : '#ff8a7a';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText(w.phase === 'won' ? 'MAIL DELIVERED!' : 'RUN OVER', W / 2, 232);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText(
    w.phase === 'won'
      ? 'Every ring threaded — the islands get their letters tonight.'
      : w.hull <= 0 ? 'The little seaplane needs a tow home.' : 'Dusk caught the courier mid-route.',
    W / 2, 276,
  );
  const rows = [
    ['Final score', w.score.toLocaleString('en-US')],
    ['Mail rings', `${w.ringsHit} / ${RING_GOAL}`],
    ['Cargo stars', String(w.starsHit)],
    ['Best combo', `×${Math.max(1, w.bestCombo)}`],
    ['Hull remaining', `${Math.round(w.hull)}%`],
  ];
  ctx.font = '700 22px system-ui, sans-serif';
  rows.forEach(([k, v], i) => {
    const y = 332 + i * 40;
    ctx.textAlign = 'left'; ctx.fillStyle = '#9fd4ff'; ctx.fillText(k, W / 2 - 240, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.fillText(v, W / 2 + 240, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('PRESS R OR ENTER TO FLY AGAIN', W / 2, 574);
}

export function draw(ctx, w, opts = {}) {
  ctx.save();
  if (w.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 22 * w.shake, (Math.random() - 0.5) * 16 * w.shake);
  }
  drawSky(ctx, w);
  drawSea(ctx, w);

  const entities = [
    ...w.rings.map((e) => ({ e, t: 'ring' })),
    ...w.hazards.map((e) => ({ e, t: 'hazard' })),
    ...w.stars.map((e) => ({ e, t: 'star' })),
  ].sort((a, b) => b.e.z - a.e.z);
  const ring = nextRing(w);
  for (const { e, t } of entities) {
    if (t === 'ring') drawRing(ctx, w, e, e === ring);
    else if (t === 'hazard') drawHazard(ctx, w, e);
    else drawStar(ctx, w, e);
  }

  for (const p of w.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawPlane(ctx, w);
  ctx.restore();

  if (w.flash > 0) {
    ctx.fillStyle = `rgba(255,70,55,${w.flash * 0.28})`;
    ctx.fillRect(0, 0, W, H);
  }
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(8,10,30,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  if (w.phase === 'title') { drawHud(ctx, w, opts.muted); drawTitle(ctx, w); }
  else if (w.phase === 'won' || w.phase === 'lost') { drawHud(ctx, w, opts.muted); drawEnd(ctx, w); }
  else drawHud(ctx, w, opts.muted);

  if (opts.paused) {
    ctx.fillStyle = 'rgba(10,16,38,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.font = '700 21px system-ui, sans-serif'; ctx.fillStyle = '#bfe3ff';
    ctx.fillText('Press P to resume · M for sound', W / 2, H / 2 + 44);
  }
}

// Boot, input, fixed-step loop, and deterministic screenshot poses.
import { createWorld, startRun, step } from './world.js';
import { draw, W, H } from './render.js';
import { ensureAudio, setEngine, sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const world = createWorld(seed);

const keys = new Set();
const pointer = { x: 0, y: 0.46, on: false, down: false };
let paused = false;

function poseForShot(name) {
  // Poses are real world states, rendered by the same code players see.
  if (name === 'start') {
    world.phase = 'title';
    world.time = 3.2;
    world.plane.bank = -0.14;
    world.rings[0].z = 1350; world.rings[0].x = 0.22; world.rings[0].y = 0.52;
    world.rings[1].z = 1900; world.rings[1].x = -0.3; world.rings[1].y = 0.42;
    return;
  }
  startRun(world);
  world.time = 18.5;
  if (name === 'play') {
    world.score = 2840; world.ringsHit = 3; world.starsHit = 5; world.combo = 3;
    world.left = 74; world.hull = 86;
    world.plane.x = -0.18; world.plane.y = 0.52; world.plane.bank = -0.34;
    world.plane.speed = 196; world.plane.throttle = 0.78; world.plane.altitude = 1330;
    world.plane.heading = 121;
    world.message = 'Dead centre! +650 · +3s'; world.messageT = 2;
    world.rings[0].z = 780; world.rings[0].x = 0.1; world.rings[0].y = 0.56;
    world.rings[1].z = 1650; world.rings[1].x = -0.42; world.rings[1].y = 0.4;
    world.rings[2].z = 2600; world.rings[2].x = 0.36; world.rings[2].y = 0.62;
    world.hazards[0].z = 2300; world.hazards[0].x = 0.78;
    world.stars[0].z = 1150; world.stars[0].x = -0.44; world.stars[0].y = 0.34;
    world.stars[1].z = 1500; world.stars[1].x = 0.52; world.stars[1].y = 0.7;
  } else if (name === 'battle') {
    world.score = 6120; world.ringsHit = 7; world.starsHit = 11; world.combo = 2;
    world.left = 41; world.hull = 57;
    world.plane.x = 0.24; world.plane.y = 0.4; world.plane.bank = 0.52;
    world.plane.speed = 238; world.plane.throttle = 0.94; world.plane.boost = true;
    world.plane.altitude = 1120; world.plane.heading = 146;
    world.message = 'Crosswind pushing right!'; world.messageT = 2;
    world.rings[0].z = 1250; world.rings[0].x = -0.36; world.rings[0].y = 0.58;
    world.hazards[1].kind = 'storm'; world.hazards[1].z = 950;
    world.hazards[1].x = 1.02; world.hazards[1].y = 0.5;
    world.hazards[2].kind = 'peak'; world.hazards[2].z = 1750;
    world.hazards[2].x = -0.72; world.hazards[2].y = 0.3;
    world.hazards[3].kind = 'birds'; world.hazards[3].z = 1450;
    world.hazards[3].x = -0.15; world.hazards[3].y = 0.78;
    for (const st of world.stars) st.z += 2600;
  } else if (name === 'end') {
    world.phase = 'won';
    world.score = 14875; world.ringsHit = 12; world.starsHit = 19;
    world.bestCombo = 8; world.hull = 72; world.left = 23;
    world.plane.x = 0.05; world.plane.y = 0.5; world.plane.bank = 0.1;
    world.message = ''; world.messageT = 0;
    for (const r of world.rings) { r.taken = true; r.z += 4000; }
  }
}

if (shot) poseForShot(shot);

function inputState() {
  return {
    left: keys.has('ArrowLeft') || keys.has('KeyA'),
    right: keys.has('ArrowRight') || keys.has('KeyD'),
    up: keys.has('ArrowUp'),
    down: keys.has('ArrowDown'),
    throttleUp: keys.has('KeyW'),
    throttleDown: keys.has('KeyS'),
    boost: keys.has('Space') || pointer.down,
    pointerX: pointer.x,
    pointerY: pointer.y,
    pointerOn: pointer.on && world.phase === 'flying',
  };
}

function begin() {
  ensureAudio();
  if (world.phase === 'title' || world.phase === 'won' || world.phase === 'lost') {
    startRun(world);
    sfx('click');
  }
}

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  ensureAudio();
  if (e.code === 'Enter' || (e.code === 'KeyR' && world.phase !== 'flying')) begin();
  else if (e.code === 'KeyR' && world.phase === 'flying') { startRun(world); }
  else if (e.code === 'KeyP' && world.phase === 'flying') paused = !paused;
  else if (e.code === 'KeyM') toggleMute();
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

function setPointer(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) / rect.width;
  const py = (e.clientY - rect.top) / rect.height;
  pointer.x = Math.max(-1, Math.min(1, (px - 0.5) * 2.6));
  pointer.y = Math.max(0.05, Math.min(0.95, (470 - py * H) / 300));
  pointer.on = true;
}
canvas.addEventListener('pointermove', setPointer);
canvas.addEventListener('pointerdown', (e) => {
  setPointer(e);
  pointer.down = true;
  begin();
});
window.addEventListener('pointerup', () => { pointer.down = false; });
canvas.addEventListener('pointerleave', () => { pointer.on = false; });

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shot) {
    draw(ctx, world, { muted: isMuted(), paused: false });
    return;
  }
  if (!paused) {
    acc += dt;
    const stepDt = 1 / 120;
    while (acc >= stepDt) {
      step(world, inputState(), stepDt);
      for (const ev of world.events) sfx(ev);
      acc -= stepDt;
    }
    setEngine(world.plane.throttle, world.phase === 'flying');
  }
  draw(ctx, world, { muted: isMuted(), paused });
}
requestAnimationFrame(frame);

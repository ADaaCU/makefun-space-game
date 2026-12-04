// Starlight Salvage: game state, physics, missions and the main loop.
// Fly with WASD / arrows, scan planets with Space, dock with E. Chart all
// five planets, recover six relics, then come home to Haven Station.

import { generateSystem, planetAt, SYSTEM_RADIUS } from './world.js';
import { createInput, pointInRect } from './input.js';
import { createAudio } from './audio.js';
import { clamp, distance } from './random.js';
import {
  VIEW_W, VIEW_H,
  drawSky, drawSun, drawPlanets, drawField, drawShip, drawParticles,
  drawFloaters, drawHud, drawToast, drawBanner, drawStationMenu,
} from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || 'keplers-reach-1';
const shot = params.get('shot') || '';

const system = generateSystem(seed);

const state = {
  mode: 'title',
  time: 0,
  score: 0,
  credits: 120,
  system,
  ship: {
    x: 1150, y: -850, vx: 0, vy: 0, angle: -Math.PI / 2,
    hull: 100, maxHull: 100, fuel: 100, maxFuel: 100,
    scanPulse: 0, shieldFlash: 0,
    engineLevel: 1, shieldLevel: 1, scannerLevel: 1,
  },
  cargo: { count: 0, capacity: 24, titanium: 0, helium: 0, bio: 0, ice: 0, gas: 0, relics: 0 },
  objectives: [
    { id: 'chart', label: 'Chart all 5 planets', progress: '0/5', done: false },
    { id: 'relics', label: 'Recover 6 lost relics', progress: '0/6', done: false },
    { id: 'home', label: 'Return to Haven Station', progress: '—', done: false },
  ],
  log: [],
  particles: [],
  floaters: [],
  toast: null,
  camera: { x: 1150 - VIEW_W / 2, y: -850 - VIEW_H / 2, shake: 0 },
  dockedStation: null,
  stationButtons: [],
  flare: { active: false, timer: 14, warn: false },
  scannedCount: 0,
  relicCount: 0,
  soldTotal: 0,
  startTime: 0,
};

function fmtTime(t) {
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
}

function logDiscovery(text, color) {
  state.log.push({ time: fmtTime(state.time), text, color: color || '#dfe9f5' });
  if (state.log.length > 40) state.log.shift();
}

function showToast(text, color, seconds = 2.6) {
  state.toast = { text, color: color || '#ffffff', life: seconds, max: seconds };
}

function addScore(n, x, y, label) {
  state.score += n;
  if (x !== undefined) {
    state.floaters.push({ x, y, text: `+${n} ${label || ''}`.trim(), color: '#ffd76a', life: 1.4, maxLife: 1.4 });
  }
}

function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 120) * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      size: 1.5 + Math.random() * 3, color,
      life: 0.5 + Math.random() * 0.6, maxLife: 1.1,
    });
  }
}

function damageHull(amount, x, y) {
  const reduced = Math.max(1, Math.round(amount * (1 - 0.18 * (state.ship.engineLevel - 1 + state.ship.shieldLevel - 1))));
  const actual = state.ship.shieldLevel >= 2 ? Math.round(reduced * 0.6) : reduced;
  state.ship.hull -= actual;
  state.ship.shieldFlash = 1;
  state.camera.shake = Math.min(14, state.camera.shake + 7);
  burst(x, y, '#ff8a5d', 14, 160);
  audio.thud();
  if (state.ship.hull <= 0) {
    state.ship.hull = 0;
    state.mode = 'gameover';
    burst(state.ship.x, state.ship.y, '#ffb347', 60, 260);
    audio.alarm();
  }
}

function nearestPlanet() {
  let best = null;
  let bestD = Infinity;
  for (const def of system.planets) {
    const p = planetAt(system, def, state.time);
    const d = distance(state.ship.x, state.ship.y, p.x, p.y) - p.radius;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { planet: best, gap: bestD };
}

function scannerRange() {
  return 260 + (state.ship.scannerLevel - 1) * 120;
}

function scanPlanet(planet, dt) {
  const range = scannerRange();
  const gap = distance(state.ship.x, state.ship.y, planet.x, planet.y) - planet.radius;
  if (gap > range) {
    planet.scanProgress = Math.max(0, planet.scanProgress - dt * 0.4);
    return;
  }
  if (planet.scanned) return;
  planet.scanProgress += dt / 1.6;
  if (Math.random() < dt * 8) {
    state.particles.push({
      x: planet.x + (Math.random() - 0.5) * planet.radius * 1.6,
      y: planet.y + (Math.random() - 0.5) * planet.radius * 1.6,
      vx: 0, vy: -20, size: 2, color: '#78dcff', life: 0.5, maxLife: 0.5,
    });
  }
  if (planet.scanProgress >= 1) {
    planet.scanned = true;
    planet.scanProgress = 1;
    state.scannedCount++;
    const yieldMap = { Titanium: 'titanium', 'Helium-3': 'helium', 'Bio Samples': 'bio', 'Ice Crystals': 'ice', 'Rare Gas': 'gas' };
    const key = yieldMap[planet.resource];
    const gained = 4;
    if (state.cargo.count + gained <= state.cargo.capacity) {
      state.cargo[key] += gained;
      state.cargo.count += gained;
    }
    addScore(150, planet.x, planet.y - planet.radius - 30, 'charted');
    logDiscovery(`${planet.name} charted — ${planet.resource} +${gained}`, planet.resourceColor);
    logDiscovery(planet.lore, '#9db8dd');
    showToast(`${planet.name} CHARTED  ·  ${planet.resource} secured`, planet.glow);
    burst(planet.x, planet.y - planet.radius, planet.glow, 24, 140);
    audio.discovered();
    refreshObjectives();
  }
}

function refreshObjectives() {
  state.objectives[0].progress = `${state.scannedCount}/5`;
  state.objectives[0].done = state.scannedCount >= 5;
  state.objectives[1].progress = `${state.relicCount}/6`;
  state.objectives[1].done = state.relicCount >= 6;
  state.objectives[2].progress = state.objectives[0].done && state.objectives[1].done ? 'READY' : '—';
}

function checkPickups() {
  const s = state.ship;
  for (const r of system.relics) {
    if (r.collected) continue;
    if (distance(s.x, s.y, r.x, r.y) < 46) {
      r.collected = true;
      state.relicCount++;
      state.cargo.relics++;
      state.cargo.count = Math.min(state.cargo.capacity, state.cargo.count + 1);
      addScore(200, r.x, r.y - 30, 'relic');
      logDiscovery(`Relic ${state.relicCount} of 6 recovered — a piece of the old fleet.`, '#ffd76a');
      showToast(`RELIC RECOVERED  (${state.relicCount}/6)`, '#ffd76a');
      burst(r.x, r.y, '#ffd76a', 26, 150);
      audio.collect();
      refreshObjectives();
    }
  }
  for (const f of system.fuelCells) {
    if (f.collected) continue;
    if (distance(s.x, s.y, f.x, f.y) < 40) {
      f.collected = true;
      s.fuel = Math.min(s.maxFuel, s.fuel + 35);
      addScore(40, f.x, f.y - 26, 'fuel');
      logDiscovery('Fuel cell salvaged — tanks topped up.', '#37e08a');
      burst(f.x, f.y, '#37e08a', 16, 120);
      audio.collect();
    }
  }
  for (const an of system.anomalies) {
    if (an.visited) continue;
    if (distance(s.x, s.y, an.x, an.y) < an.radius) {
      an.visited = true;
      addScore(120, an.x, an.y - 40, 'anomaly');
      logDiscovery(`${an.name} — ${an.hint}`, '#d8aaff');
      showToast(`ANOMALY: ${an.name}`, '#d8aaff');
      burst(an.x, an.y, '#c98aff', 30, 130);
      audio.discovered();
    }
  }
}

function checkAsteroids(dt) {
  const s = state.ship;
  for (const a of system.asteroids) {
    const d = distance(s.x, s.y, a.x, a.y);
    if (d < a.radius + 16) {
      const nx = (s.x - a.x) / (d || 1);
      const ny = (s.y - a.y) / (d || 1);
      s.x = a.x + nx * (a.radius + 17);
      s.y = a.y + ny * (a.radius + 17);
      const push = 140;
      s.vx = nx * push + s.vx * 0.2;
      s.vy = ny * push + s.vy * 0.2;
      damageHull(9, s.x, s.y);
      showToast('HULL HIT — asteroid strike!', '#ff8a7d', 1.4);
    }
  }
}

function checkSun(dt) {
  const s = state.ship;
  const d = distance(s.x, s.y, 0, 0);
  if (d < system.sun.radius + 120) {
    if (Math.random() < dt * 2) {
      damageHull(2, s.x, s.y);
      showToast('WARNING — solar flare zone!', '#ff9a3d', 1.2);
    }
    if (state.flare.warn === false) {
      state.flare.warn = true;
    }
  } else {
    state.flare.warn = false;
  }
}

function nearestStation() {
  let best = null;
  let bestD = Infinity;
  for (const st of system.stations) {
    const d = distance(state.ship.x, state.ship.y, st.x, st.y) - st.radius;
    if (d < bestD) {
      bestD = d;
      best = st;
    }
  }
  return { station: best, gap: bestD };
}

function dock(station) {
  state.dockedStation = station;
  state.mode = 'docked';
  state.ship.vx = 0;
  state.ship.vy = 0;
  audio.dock();
  if (station.home && state.objectives[0].done && state.objectives[1].done && !state.objectives[2].done) {
    state.objectives[2].done = true;
    state.objectives[2].progress = 'DONE';
    state.mode = 'victory';
    addScore(500);
    audio.win();
    logDiscovery('Returned home with the system charted and the relics aboard.', '#37e08a');
  } else {
    showToast(`Docked at ${station.name}`, '#7fb2ff');
  }
}

function stationButtonList() {
  const s = state.ship;
  const c = state.cargo;
  const sellValue = c.titanium * 12 + c.helium * 18 + c.bio * 15 + c.ice * 10 + c.gas * 22 + c.relics * 60;
  const repairCost = Math.ceil((s.maxHull - s.hull) * 1.5);
  const fuelCost = Math.ceil((s.maxFuel - s.fuel) * 1.2);
  const bx = (VIEW_W - 560) / 2 + 40;
  const bw = 480;
  const bh = 40;
  const y0 = (VIEW_H - 430) / 2 + 150;
  return [
    {
      id: 'repair', label: `Repair hull  —  ₡${repairCost}`, sub: s.hull >= s.maxHull ? 'Hull already at full strength' : `Restore ${Math.ceil(s.maxHull - s.hull)} hull`,
      x: bx, y: y0, w: bw, h: bh, disabled: s.hull >= s.maxHull || state.credits < repairCost,
    },
    {
      id: 'fuel', label: `Refuel  —  ₡${fuelCost}`, sub: s.fuel >= s.maxFuel ? 'Tanks already full' : `Top up ${Math.ceil(s.maxFuel - s.fuel)} fuel`,
      x: bx, y: y0 + 48, w: bw, h: bh, disabled: s.fuel >= s.maxFuel || state.credits < fuelCost,
    },
    {
      id: 'sell', label: `Sell cargo  —  earn ₡${sellValue}`, sub: c.count === 0 ? 'Hold is empty — go salvage something' : `${c.count} units aboard`,
      x: bx, y: y0 + 96, w: bw, h: bh, disabled: c.count === 0,
    },
    {
      id: 'engine', label: `Engine Mk ${s.engineLevel + 1}  —  ₡${220 * s.engineLevel}`, sub: s.engineLevel >= 3 ? 'Already maxed out' : 'Faster thrust, less fuel burn',
      x: bx, y: y0 + 144, w: bw, h: bh, disabled: s.engineLevel >= 3 || state.credits < 220 * s.engineLevel,
    },
    {
      id: 'shield', label: `Shield Mk ${s.shieldLevel + 1}  —  ₡${200 * s.shieldLevel}`, sub: s.shieldLevel >= 3 ? 'Already maxed out' : 'Asteroids hurt far less',
      x: bx, y: y0 + 192, w: bw, h: bh, disabled: s.shieldLevel >= 3 || state.credits < 200 * s.shieldLevel,
    },
  ];
}

function runStationAction(id) {
  const s = state.ship;
  const c = state.cargo;
  if (id === 'repair') {
    const cost = Math.ceil((s.maxHull - s.hull) * 1.5);
    if (state.credits >= cost && s.hull < s.maxHull) {
      state.credits -= cost;
      s.hull = s.maxHull;
      audio.buy();
      showToast('Hull repaired to full.', '#37e08a');
    }
  } else if (id === 'fuel') {
    const cost = Math.ceil((s.maxFuel - s.fuel) * 1.2);
    if (state.credits >= cost && s.fuel < s.maxFuel) {
      state.credits -= cost;
      s.fuel = s.maxFuel;
      audio.buy();
      showToast('Tanks full. Fly far, pilot.', '#37e08a');
    }
  } else if (id === 'sell') {
    const value = c.titanium * 12 + c.helium * 18 + c.bio * 15 + c.ice * 10 + c.gas * 22 + c.relics * 60;
    if (value > 0) {
      state.credits += value;
      state.soldTotal += value;
      addScore(value);
      c.titanium = 0; c.helium = 0; c.bio = 0; c.ice = 0; c.gas = 0;
      c.count = c.relics;
      audio.buy();
      showToast(`Sold salvage for ₡${value}.`, '#ffd76a');
      logDiscovery(`Sold cargo at ${state.dockedStation.name} — ₡${value}.`, '#ffd76a');
    }
  } else if (id === 'engine' && s.engineLevel < 3) {
    const cost = 220 * s.engineLevel;
    if (state.credits >= cost) {
      state.credits -= cost;
      s.engineLevel++;
      s.maxFuel += 20;
      audio.buy();
      showToast(`Engine upgraded to Mk ${s.engineLevel}.`, '#7fb2ff');
    }
  } else if (id === 'shield' && s.shieldLevel < 3) {
    const cost = 200 * s.shieldLevel;
    if (state.credits >= cost) {
      state.credits -= cost;
      s.shieldLevel++;
      s.maxHull += 30;
      s.hull = s.maxHull;
      audio.buy();
      showToast(`Shield upgraded to Mk ${s.shieldLevel}.`, '#7fb2ff');
    }
  }
}

function update(dt) {
  state.time += dt;
  const s = state.ship;

  if (state.toast) {
    state.toast.life -= dt;
    if (state.toast.life <= 0) state.toast = null;
  }
  s.scanPulse = Math.max(0, s.scanPulse - dt * 1.4);
  s.shieldFlash = Math.max(0, s.shieldFlash - dt * 2.5);
  state.camera.shake = Math.max(0, state.camera.shake - dt * 22);

  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  if (state.mode !== 'playing') return;

  const thrust = 260 * (1 + 0.35 * (s.engineLevel - 1));
  let ax = 0;
  let ay = 0;
  if (input.isDown('up')) ay -= 1;
  if (input.isDown('down')) ay += 1;
  if (input.isDown('left')) ax -= 1;
  if (input.isDown('right')) ax += 1;
  const thrusting = (ax !== 0 || ay !== 0) && s.fuel > 0;
  if (thrusting) {
    const len = Math.hypot(ax, ay);
    ax /= len;
    ay /= len;
    s.vx += ax * thrust * dt;
    s.vy += ay * thrust * dt;
    s.angle = Math.atan2(ay, ax);
    s.fuel = Math.max(0, s.fuel - dt * (1.1 - 0.15 * (s.engineLevel - 1)));
    if (Math.random() < dt * 30) {
      state.particles.push({
        x: s.x - Math.cos(s.angle) * 16, y: s.y - Math.sin(s.angle) * 16,
        vx: -Math.cos(s.angle) * 60 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(s.angle) * 60 + (Math.random() - 0.5) * 30,
        size: 2 + Math.random() * 2, color: '#ffb347', life: 0.4, maxLife: 0.4,
      });
    }
  }
  const drag = Math.pow(0.4, dt);
  s.vx *= drag;
  s.vy *= drag;
  const maxSpeed = 340 * (1 + 0.25 * (s.engineLevel - 1));
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > maxSpeed) {
    s.vx = (s.vx / speed) * maxSpeed;
    s.vy = (s.vy / speed) * maxSpeed;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  const bound = SYSTEM_RADIUS + 400;
  s.x = clamp(s.x, -bound, bound);
  s.y = clamp(s.y, -bound, bound);

  if (input.wasPressed('scan')) {
    s.scanPulse = 1;
    audio.scan();
    const { planet, gap } = nearestPlanet();
    if (planet && gap < scannerRange() + 60) {
      scanPlanet(planet, 0.9);
    } else {
      showToast('Scan pulse out — nothing in range.', '#9db8dd', 1.2);
    }
  }
  const { planet } = nearestPlanet();
  if (planet && !planet.scanned && input.isDown('scan')) {
    scanPlanet(planet, dt);
  }

  if (input.wasPressed('interact')) {
    const { station, gap } = nearestStation();
    if (station && gap < 90) dock(station);
  }

  checkPickups();
  checkAsteroids(dt);
  checkSun(dt);

  if (s.fuel <= 0 && !state.toast) {
    showToast('OUT OF FUEL — drift to a station or find a fuel cell!', '#ff8a7d', 2);
    audio.alarm();
  }
}

function render() {
  const s = state.ship;
  const targetX = s.x - VIEW_W / 2;
  const targetY = s.y - VIEW_H / 2;
  state.camera.x += (targetX - state.camera.x) * 0.12;
  state.camera.y += (targetY - state.camera.y) * 0.12;
  const shakeX = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake : 0;
  const shakeY = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake : 0;
  const camera = { x: state.camera.x + shakeX, y: state.camera.y + shakeY };

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, camera, system, state.time);
  drawSun(ctx, camera, system, state.time);
  drawPlanets(ctx, camera, system, state.time);
  drawField(ctx, camera, system, state.time);
  drawParticles(ctx, camera, state.particles);
  const thrusting = state.mode === 'playing' && (input.isDown('up') || input.isDown('down') || input.isDown('left') || input.isDown('right')) && s.fuel > 0;
  if (state.mode !== 'gameover') drawShip(ctx, camera, s, state.time, thrusting);
  drawFloaters(ctx, camera, state.floaters);

  if (state.mode === 'title') {
    drawBanner(ctx, 'STARLIGHT SALVAGE', [
      { text: 'Chart the five worlds of Kepler’s Reach. Recover the six lost relics.', bold: true },
      { text: 'Then bring it all home to Haven Station.' },
      { text: 'WASD / arrows — fly      SPACE — scan      E — dock & collect', color: '#9db8dd' },
      { text: 'Click or press Enter to launch', color: '#ffd76a', bold: true },
    ]);
    drawHud(ctx, state);
  } else if (state.mode === 'playing' || state.mode === 'paused') {
    drawHud(ctx, state);
    drawToast(ctx, state.toast);
    if (state.mode === 'paused') {
      drawBanner(ctx, 'PAUSED', [
        { text: 'The stars will wait.', color: '#9db8dd' },
        { text: 'Press P to keep flying', color: '#ffd76a', bold: true },
      ], '#ffd76a');
    }
  } else if (state.mode === 'docked') {
    drawHud(ctx, state);
    state.stationButtons = stationButtonList();
    for (const b of state.stationButtons) {
      b.hover = pointInRect(input.mouse.x, input.mouse.y, b);
    }
    drawStationMenu(ctx, state, state.stationButtons);
  } else if (state.mode === 'gameover') {
    drawHud(ctx, state);
    drawBanner(ctx, 'SHIP LOST', [
      { text: 'Your hull gave out among the stars of Kepler’s Reach.', bold: true },
      { text: `Score ${state.score.toLocaleString('en-US')}  ·  ${state.scannedCount}/5 planets charted  ·  ${state.relicCount}/6 relics`, color: '#9db8dd' },
      { text: 'Press Enter to fly again', color: '#ffd76a', bold: true },
    ], '#ff5d5d');
  } else if (state.mode === 'victory') {
    drawHud(ctx, state);
    drawBanner(ctx, 'MISSION COMPLETE', [
      { text: 'Five worlds charted. Six relics home. The Reach remembers your name.', bold: true },
      { text: `Final score ${state.score.toLocaleString('en-US')}  ·  ₡${state.credits.toLocaleString('en-US')} earned  ·  ${fmtTime(state.time)} flight time`, color: '#ffd76a' },
      { text: 'Press Enter to explore again', color: '#9db8dd', bold: true },
    ], '#37e08a');
  }
}

function handleMenus() {
  if (state.mode === 'title' && (input.wasPressed('confirm') || input.mouse.clicked)) {
    audio.unlock();
    audio.blip();
    state.mode = 'playing';
    state.startTime = state.time;
    logDiscovery('Launched from Haven Station. The Reach is open.', '#7fb2ff');
    showToast('Fly to a planet and press SPACE to scan it', '#ffffff', 3.5);
  } else if (state.mode === 'playing' && input.wasPressed('pause')) {
    state.mode = 'paused';
  } else if (state.mode === 'paused' && input.wasPressed('pause')) {
    state.mode = 'playing';
  } else if ((state.mode === 'gameover' || state.mode === 'victory') && input.wasPressed('confirm')) {
    location.reload();
  } else if (state.mode === 'docked') {
    if (input.wasPressed('escape') || input.wasPressed('interact')) {
      state.mode = 'playing';
      state.dockedStation = null;
      showToast('Undocked. Fly safe, pilot.', '#7fb2ff');
    } else if (input.mouse.clicked) {
      for (const b of state.stationButtons) {
        if (!b.disabled && pointInRect(input.mouse.x, input.mouse.y, b)) {
          runStationAction(b.id);
          break;
        }
      }
    }
  }
  if (input.wasPressed('mute')) {
    const muted = audio.toggleMute();
    showToast(muted ? 'Sound off' : 'Sound on', '#9db8dd', 1);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleMenus();
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Screenshot staging: ?shot=start|orbit|salvage|victory&seed=…
// Puts the game into a fixed, lively scene so each screenshot is a real
// render of the game's own code, not a mock-up.
if (shot) {
  applyShot(shot, state, system);
  state.mode = shot === 'start' ? 'title' : 'playing';
  if (shot === 'victory') state.mode = 'victory';
  if (shot === 'docked') state.mode = 'docked';
} else {
  logDiscovery('Welcome, pilot. Haven Station is home.', '#7fb2ff');
}

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

requestAnimationFrame(frame);

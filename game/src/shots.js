// Screenshot staging for Starlight Salvage.
// ?shot=start|orbit|salvage|victory|docked&seed=… drops the game into a
// fixed, lively scene at a fixed clock, so every screenshot is a real render
// of the game's own code with the HUD, the log and the objectives visible.

import { planetAt } from './world.js';
import { distance } from './random.js';

function setLog(state, entries) {
  state.log = entries.map(([time, text, color]) => ({ time, text, color }));
}

export function applyShot(shot, state, system) {
  const s = state.ship;
  state.time = 95.4;

  if (shot === 'start') {
    s.x = 1150;
    s.y = -850;
    s.angle = -Math.PI / 2;
    s.hull = 100;
    s.fuel = 100;
    state.credits = 120;
    state.score = 0;
    setLog(state, [
      ['00:00', 'Welcome, pilot. Haven Station is home.', '#7fb2ff'],
      ['00:02', 'Five worlds to chart. Six relics to find.', '#dfe9f5'],
    ]);
    state.camera.x = s.x - 640;
    state.camera.y = s.y - 360;
    return;
  }

  if (shot === 'orbit') {
    const aurelia = planetAt(system, system.planets[4], state.time);
    s.x = aurelia.x - aurelia.radius - 260;
    s.y = aurelia.y - 120;
    s.vx = 40;
    s.vy = -20;
    s.angle = 0.5;
    s.hull = 86;
    s.fuel = 71;
    s.scanPulse = 0.55;
    state.credits = 342;
    state.score = 1240;
    state.cargo.titanium = 4;
    state.cargo.helium = 4;
    state.cargo.bio = 2;
    state.cargo.count = 10;
    system.planets[0].scanned = true;
    system.planets[1].scanned = true;
    system.planets[2].scanned = true;
    state.scannedCount = 3;
    system.planets[3].scanProgress = 0.62;
    const relic = system.relics[0];
    relic.collected = true;
    state.relicCount = 1;
    state.cargo.relics = 1;
    state.cargo.count = 11;
    system.anomalies[0].visited = true;
    setLog(state, [
      ['01:12', 'Vulcanis charted — Titanium +4', '#c9d4e3'],
      ['01:12', 'Rivers of molten rock. The old mining rigs still blink.', '#9db8dd'],
      ['01:31', 'Thalassa charted — Helium-3 +4', '#8fe3ff'],
      ['01:58', 'Relic 1 of 6 recovered — a piece of the old fleet.', '#ffd76a'],
      ['02:20', 'The Whisper — A signal that answers in your own voice.', '#d8aaff'],
      ['02:35', 'Scanning Aurelia… hold SPACE to finish the chart.', '#ffd98a'],
    ]);
    state.objectives[0].progress = '3/5';
    state.objectives[1].progress = '1/6';
    state.toast = { text: 'Scanning Aurelia… hold SPACE', color: '#ffd98a', life: 99, max: 99 };
    state.camera.x = s.x - 640;
    state.camera.y = s.y - 360;
    return;
  }

  if (shot === 'salvage') {
    const beltRock = system.asteroids[10];
    s.x = beltRock.x + 180;
    s.y = beltRock.y - 90;
    s.vx = -30;
    s.vy = 25;
    s.angle = Math.PI * 0.7;
    s.hull = 64;
    s.fuel = 58;
    state.credits = 486;
    state.score = 2310;
    state.cargo.titanium = 8;
    state.cargo.helium = 4;
    state.cargo.bio = 4;
    state.cargo.ice = 2;
    state.cargo.relics = 3;
    state.cargo.count = 21;
    system.planets[0].scanned = true;
    system.planets[1].scanned = true;
    system.planets[2].scanned = true;
    system.planets[3].scanned = true;
    state.scannedCount = 4;
    system.relics[0].collected = true;
    system.relics[1].collected = true;
    system.relics[2].collected = true;
    state.relicCount = 3;
    // Park the next relic just ahead of the ship so its gold ring is in frame.
    system.relics[3].x = s.x + 190;
    system.relics[3].y = s.y - 70;
    system.anomalies[1].visited = true;
    setLog(state, [
      ['02:41', 'Cryo charted — Ice Crystals +4', '#d8f6ff'],
      ['03:05', 'Relic 2 of 6 recovered — a piece of the old fleet.', '#ffd76a'],
      ['03:22', 'Derelict Ark — A colony ship, crew manifest: zero.', '#d8aaff'],
      ['03:40', 'Relic 3 of 6 recovered — a piece of the old fleet.', '#ffd76a'],
      ['03:55', 'Fuel cell salvaged — tanks topped up.', '#37e08a'],
      ['04:10', 'Asteroid belt ahead — shields up, pilot.', '#ff8a7d'],
    ]);
    state.objectives[0].progress = '4/5';
    state.objectives[1].progress = '3/6';
    state.toast = { text: 'RELIC dead ahead — fly through the gold ring', color: '#ffd76a', life: 99, max: 99 };
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      state.particles.push({
        x: s.x + Math.cos(a) * 90, y: s.y + Math.sin(a) * 90,
        vx: Math.cos(a) * 30, vy: Math.sin(a) * 30,
        size: 2, color: i % 2 ? '#ffd76a' : '#ff9a3d', life: 0.9, maxLife: 0.9,
      });
    }
    state.floaters.push({ x: s.x + 40, y: s.y - 60, text: '+200 relic', color: '#ffd76a', life: 1.4, maxLife: 1.4 });
    state.camera.x = s.x - 640;
    state.camera.y = s.y - 360;
    return;
  }

  if (shot === 'victory') {
    for (const p of system.planets) p.scanned = true;
    for (const r of system.relics) r.collected = true;
    for (const a of system.anomalies) a.visited = true;
    state.scannedCount = 5;
    state.relicCount = 6;
    state.objectives[0].progress = '5/5';
    state.objectives[0].done = true;
    state.objectives[1].progress = '6/6';
    state.objectives[1].done = true;
    state.objectives[2].progress = 'DONE';
    state.objectives[2].done = true;
    s.x = 950;
    s.y = -620;
    s.hull = 100;
    s.fuel = 100;
    state.credits = 1480;
    state.score = 5840;
    state.cargo.relics = 6;
    state.cargo.count = 6;
    setLog(state, [
      ['05:12', 'Aurelia charted — Rare Gas +4', '#ffe1a1'],
      ['05:40', 'Relic 6 of 6 recovered — the set is whole.', '#ffd76a'],
      ['05:58', 'The Hollow — A patch of space where the stars go out.', '#d8aaff'],
      ['06:21', 'All five worlds charted. All six relics aboard.', '#37e08a'],
      ['06:33', 'Returned home with the system charted.', '#37e08a'],
    ]);
    state.camera.x = s.x - 640;
    state.camera.y = s.y - 360;
    return;
  }

  if (shot === 'docked') {
    const station = system.stations[0];
    s.x = station.x;
    s.y = station.y;
    s.hull = 62;
    s.fuel = 44;
    state.credits = 486;
    state.score = 2310;
    state.cargo.titanium = 8;
    state.cargo.helium = 4;
    state.cargo.bio = 4;
    state.cargo.ice = 2;
    state.cargo.relics = 3;
    state.cargo.count = 21;
    system.planets[0].scanned = true;
    system.planets[1].scanned = true;
    state.scannedCount = 2;
    state.relicCount = 3;
    state.dockedStation = station;
    setLog(state, [
      ['03:05', 'Relic 2 of 6 recovered — a piece of the old fleet.', '#ffd76a'],
      ['03:40', 'Relic 3 of 6 recovered — a piece of the old fleet.', '#ffd76a'],
      ['04:02', 'Docked at Haven Station. Repair, refuel, sell.', '#7fb2ff'],
    ]);
    state.objectives[0].progress = '2/5';
    state.objectives[1].progress = '3/6';
    state.camera.x = s.x - 640;
    state.camera.y = s.y - 360;
    return;
  }

  // Unknown shot name: leave the game at its title.
  state.camera.x = s.x - 640;
  state.camera.y = s.y - 360;
}

export function nearestVisibleRelic(system, ship) {
  let best = null;
  let bestD = Infinity;
  for (const r of system.relics) {
    if (r.collected) continue;
    const d = distance(ship.x, ship.y, r.x, r.y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

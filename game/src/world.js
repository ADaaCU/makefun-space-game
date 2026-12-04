// The star system of Starlight Salvage: Kepler's Reach.
// One seed builds one system: a sun, five chartable planets, an asteroid
// belt full of salvage, two stations and three anomaly sites. Planets drift
// slowly along their orbits, so the system feels alive without ever moving
// a destination out of reach.

import { makeRng } from './random.js';

export const SYSTEM_RADIUS = 6200;

const PLANET_DEFS = [
  {
    id: 'vulcanis',
    name: 'Vulcanis',
    kind: 'Lava world',
    color: '#e2583e',
    dark: '#7e2413',
    glow: '#ff9a3d',
    radius: 150,
    orbit: 1500,
    resource: 'Titanium',
    resourceColor: '#c9d4e3',
    lore: 'Rivers of molten rock. The old mining rigs still blink down there.',
  },
  {
    id: 'thalassa',
    name: 'Thalassa',
    kind: 'Ocean world',
    color: '#2f7fd0',
    dark: '#123a63',
    glow: '#6fc3ff',
    radius: 185,
    orbit: 2350,
    resource: 'Helium-3',
    resourceColor: '#8fe3ff',
    lore: 'One endless sea. Sonar caught something huge moving under the ice shelf.',
  },
  {
    id: 'verdant',
    name: 'Verdant',
    kind: 'Jungle world',
    color: '#3fae5a',
    dark: '#14532a',
    glow: '#9be15d',
    radius: 170,
    orbit: 3200,
    resource: 'Bio Samples',
    resourceColor: '#b6f09a',
    lore: 'Canopy readings hum at a frequency no plant should make.',
  },
  {
    id: 'cryo',
    name: 'Cryo',
    kind: 'Ice world',
    color: '#bfe6f2',
    dark: '#5d8ba3',
    glow: '#eafcff',
    radius: 140,
    orbit: 4100,
    resource: 'Ice Crystals',
    resourceColor: '#d8f6ff',
    lore: 'A frozen ocean, a buried signal, and footprints that stop mid-step.',
  },
  {
    id: 'aurelia',
    name: 'Aurelia',
    kind: 'Ringed giant',
    color: '#d9a45b',
    dark: '#7a5320',
    glow: '#ffd98a',
    radius: 260,
    orbit: 5000,
    resource: 'Rare Gas',
    resourceColor: '#ffe1a1',
    lore: 'Its rings are wreckage: a fleet that never came home, ground to glitter.',
  },
];

export function generateSystem(seedText) {
  const rng = makeRng(seedText);
  const system = {
    seed: seedText,
    sun: { x: 0, y: 0, radius: 320 },
    planets: [],
    asteroids: [],
    stations: [],
    anomalies: [],
    relics: [],
    fuelCells: [],
    nebulae: [],
    stars: [],
  };

  for (const def of PLANET_DEFS) {
    const angle = rng.range(0, Math.PI * 2);
    system.planets.push({
      ...def,
      angle,
      orbitSpeed: rng.range(0.008, 0.02) * (rng.chance(0.5) ? 1 : -1),
      scanned: false,
      scanProgress: 0,
      moons: def.id === 'aurelia' ? 2 : rng.int(0, 1),
    });
  }

  // Asteroid belt between Verdant and Cryo, plus a sparse outer field.
  for (let i = 0; i < 150; i++) {
    const belt = rng.chance(0.75);
    const orbit = belt ? rng.range(3450, 3900) : rng.range(5200, 5900);
    const angle = rng.range(0, Math.PI * 2);
    system.asteroids.push({
      x: Math.cos(angle) * orbit,
      y: Math.sin(angle) * orbit,
      radius: rng.range(10, 34),
      spin: rng.range(-0.6, 0.6),
      angle: rng.range(0, Math.PI * 2),
      shade: rng.range(0.55, 1),
      drift: rng.range(0.5, 2),
    });
  }

  // Home station near the sun, trade station out by Aurelia.
  system.stations.push({
    id: 'home',
    name: 'HAVEN STATION',
    x: 950,
    y: -620,
    radius: 64,
    home: true,
    blurb: 'Home port. Repair, refuel and sell salvage here.',
  });
  system.stations.push({
    id: 'trade',
    name: 'WAYFARER GATE',
    x: -4300,
    y: 2600,
    radius: 56,
    home: false,
    blurb: 'A trader outpost. Better prices, longer trip.',
  });

  const anomalyNames = [
    { name: 'The Whisper', hint: 'A signal that answers in your own voice.' },
    { name: 'Derelict Ark', hint: 'A colony ship, crew manifest: zero, cargo: one.' },
    { name: 'The Hollow', hint: 'A patch of space where the stars go out.' },
  ];
  for (const a of anomalyNames) {
    const angle = rng.range(0, Math.PI * 2);
    const orbit = rng.range(1800, 5600);
    system.anomalies.push({
      ...a,
      x: Math.cos(angle) * orbit,
      y: Math.sin(angle) * orbit,
      radius: 90,
      visited: false,
      pulse: rng.range(0, Math.PI * 2),
    });
  }

  // Six lost relics hidden in the belt and near anomalies.
  const relicSpots = [];
  for (let i = 0; i < 4; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const orbit = rng.range(3450, 3900);
    relicSpots.push([Math.cos(angle) * orbit, Math.sin(angle) * orbit]);
  }
  for (const a of system.anomalies.slice(0, 2)) {
    relicSpots.push([a.x + rng.range(-220, 220), a.y + rng.range(-220, 220)]);
  }
  relicSpots.forEach(([x, y], i) => {
    system.relics.push({
      id: `relic-${i + 1}`,
      name: `Relic ${i + 1} of 6`,
      x,
      y,
      radius: 22,
      collected: false,
      bob: rng.range(0, Math.PI * 2),
    });
  });

  // Drifting fuel cells for pilots who fly too far from home.
  for (let i = 0; i < 10; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const orbit = rng.range(1200, 5800);
    system.fuelCells.push({
      x: Math.cos(angle) * orbit,
      y: Math.sin(angle) * orbit,
      radius: 18,
      collected: false,
      bob: rng.range(0, Math.PI * 2),
    });
  }

  // Painted nebula clouds and background stars, fixed to the sky.
  const nebulaColors = [
    ['#3b2a7a', '#7a2a6d'],
    ['#173a6b', '#1f7a6d'],
    ['#6b173a', '#3b2a7a'],
  ];
  for (let i = 0; i < 7; i++) {
    const pair = nebulaColors[i % nebulaColors.length];
    system.nebulae.push({
      x: rng.range(-5200, 5200),
      y: rng.range(-5200, 5200),
      radius: rng.range(700, 1500),
      colorA: pair[0],
      colorB: pair[1],
    });
  }
  for (let i = 0; i < 420; i++) {
    system.stars.push({
      x: rng.range(-6400, 6400),
      y: rng.range(-6400, 6400),
      size: rng.range(0.6, 2.4),
      twinkle: rng.range(0, Math.PI * 2),
      layer: i % 3,
    });
  }

  return system;
}

export function planetPosition(planet, timeSeconds) {
  const a = planet.angle + planet.orbitSpeed * timeSeconds;
  return {
    x: Math.cos(a) * planet.orbit,
    y: Math.sin(a) * planet.orbit,
  };
}

export function planetAt(system, planet, timeSeconds) {
  const pos = planetPosition(planet, timeSeconds);
  return { ...planet, x: pos.x, y: pos.y };
}

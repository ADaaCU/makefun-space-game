// All drawing for Starlight Salvage: the sky, the system, the ship, the
// particles, the HUD with its resource figures, the discovery log and the
// menus. Everything is canvas 2D, no image assets, so the game is a few
// static files and the screenshots are renders of this code alone.

import { planetAt, SYSTEM_RADIUS } from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(8, 14, 34, ${alpha})`;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.font = `${bold ? '700' : '400'} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(255,255,255,0.14)') {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

export function drawSky(ctx, camera, system, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.55, '#0a1030');
  g.addColorStop(1, '#120a2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (const n of system.nebulae) {
    const sx = n.x - camera.x;
    const sy = n.y - camera.y;
    if (sx < -n.radius || sx > VIEW_W + n.radius || sy < -n.radius || sy > VIEW_H + n.radius) continue;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.radius);
    rg.addColorStop(0, n.colorA + '55');
    rg.addColorStop(0.6, n.colorB + '2e');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(sx, sy, n.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const s of system.stars) {
    const parallax = 0.25 + s.layer * 0.25;
    let sx = (s.x - camera.x * parallax) % 2600;
    let sy = (s.y - camera.y * parallax) % 1600;
    if (sx < 0) sx += 2600;
    if (sy < 0) sy += 1600;
    const tw = 0.55 + 0.45 * Math.sin(time * 2 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, s.size, s.size);
    ctx.globalAlpha = 1;
  }
}

export function drawSun(ctx, camera, system, time) {
  const sx = system.sun.x - camera.x;
  const sy = system.sun.y - camera.y;
  const r = system.sun.radius;
  const glow = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r * 3.2);
  glow.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 120, 40, 0.18)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - r * 0.25, sy - r * 0.25, r * 0.1, sx, sy, r);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.55, '#ffb347');
  body.addColorStop(1, '#ff6a00');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 200, 90, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = time * 0.25 + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(sx, sy, r + 14 + 8 * Math.sin(time * 1.7 + i * 2.1), a, a + 0.5);
    ctx.stroke();
  }
  text(ctx, 'KEPLER PRIME', sx, sy + r + 26, 13, '#ffcf7d', 'center', true);
}

export function drawPlanets(ctx, camera, system, time) {
  for (const def of system.planets) {
    const p = planetAt(system, def, time);
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < -p.radius - 260 || sx > VIEW_W + p.radius + 260 || sy < -p.radius - 260 || sy > VIEW_H + p.radius + 260) continue;

    ctx.strokeStyle = 'rgba(140, 190, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-camera.x, -camera.y, p.orbit, 0, Math.PI * 2);
    ctx.stroke();

    if (p.id === 'aurelia') {
      ctx.strokeStyle = 'rgba(255, 220, 150, 0.55)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(sx, sy, p.radius * 1.7, p.radius * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 220, 150, 0.25)';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.ellipse(sx, sy, p.radius * 1.95, p.radius * 0.5, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }

    const body = ctx.createRadialGradient(
      sx - p.radius * 0.35, sy - p.radius * 0.35, p.radius * 0.1, sx, sy, p.radius,
    );
    body.addColorStop(0, p.color);
    body.addColorStop(1, p.dark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 5; i++) {
      const a = (i * 2.4 + p.angle) % (Math.PI * 2);
      const d = p.radius * (0.35 + (i % 3) * 0.18);
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d, p.radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = p.scanned ? p.glow : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = p.scanned ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius + 6, 0, Math.PI * 2);
    ctx.stroke();

    if (p.scanProgress > 0 && !p.scanned) {
      ctx.strokeStyle = p.glow;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.scanProgress);
      ctx.stroke();
    }

    text(ctx, p.name.toUpperCase(), sx, sy - p.radius - 24, 15, '#ffffff', 'center', true);
    text(ctx, `${p.kind}  ·  ${p.scanned ? 'CHARTED ✓' : 'unscanned'}`, sx, sy - p.radius - 6, 11, p.scanned ? p.glow : '#9db8dd', 'center');
    if (p.scanned) {
      text(ctx, `⬢ ${p.resource}`, sx, sy + p.radius + 20, 12, p.resourceColor, 'center', true);
    }
  }
}

export function drawField(ctx, camera, system, time) {
  for (const a of system.asteroids) {
    const sx = a.x - camera.x;
    const sy = a.y - camera.y;
    if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 60) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.angle + time * a.spin * 0.1);
    ctx.fillStyle = `rgb(${Math.round(120 * a.shade)}, ${Math.round(116 * a.shade)}, ${Math.round(128 * a.shade)})`;
    ctx.beginPath();
    const pts = 8;
    for (let i = 0; i < pts; i++) {
      const ang = (i / pts) * Math.PI * 2;
      const rr = a.radius * (0.75 + 0.25 * Math.sin(i * 2.7 + a.radius));
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  for (const st of system.stations) {
    const sx = st.x - camera.x;
    const sy = st.y - camera.y;
    if (sx < -160 || sx > VIEW_W + 160 || sy < -160 || sy > VIEW_H + 160) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(time * 0.4) * 0.05);
    ctx.fillStyle = '#2b3d5c';
    roundRect(ctx, -52, -14, 104, 28, 8);
    ctx.fill();
    ctx.strokeStyle = '#7fb2ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#7fb2ff';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a1030';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(-40, -4, 10, 8);
    ctx.fillRect(30, -4, 10, 8);
    ctx.restore();
    const pulse = 0.6 + 0.4 * Math.sin(time * 2.4);
    ctx.strokeStyle = `rgba(127, 178, 255, ${0.25 + 0.35 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, st.radius + 8 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, st.name, sx, sy - st.radius - 22, 13, '#cfe4ff', 'center', true);
    text(ctx, st.home ? 'HOME PORT — press E to dock' : 'press E to dock', sx, sy - st.radius - 6, 11, '#9db8dd', 'center');
  }

  for (const an of system.anomalies) {
    const sx = an.x - camera.x;
    const sy = an.y - camera.y;
    if (sx < -160 || sx > VIEW_W + 160 || sy < -160 || sy > VIEW_H + 160) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 2 + an.pulse);
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, an.radius);
    g.addColorStop(0, `rgba(190, 120, 255, ${0.35 + 0.2 * pulse})`);
    g.addColorStop(1, 'rgba(190, 120, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, an.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(216, 170, 255, ${0.5 + 0.4 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 26 + pulse * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, 12, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, an.visited ? an.name : '?  ANOMALY', sx, sy - an.radius - 8, 12, '#d8aaff', 'center', true);
  }

  for (const r of system.relics) {
    if (r.collected) continue;
    const bob = Math.sin(time * 2 + r.bob) * 5;
    const sx = r.x - camera.x;
    const sy = r.y - camera.y + bob;
    if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 60) continue;
    const glow = 0.5 + 0.5 * Math.sin(time * 3 + r.bob);
    ctx.strokeStyle = `rgba(255, 215, 120, ${0.4 + 0.4 * glow})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 30 + glow * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 14);
    ctx.lineTo(sx + 10, sy);
    ctx.lineTo(sx, sy + 14);
    ctx.lineTo(sx - 10, sy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a4d00';
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'RELIC', sx, sy + 34, 11, '#ffd76a', 'center', true);
  }

  for (const f of system.fuelCells) {
    if (f.collected) continue;
    const bob = Math.sin(time * 2.4 + f.bob) * 4;
    const sx = f.x - camera.x;
    const sy = f.y - camera.y + bob;
    if (sx < -50 || sx > VIEW_W + 50 || sy < -50 || sy > VIEW_H + 50) continue;
    ctx.fillStyle = '#37e08a';
    roundRect(ctx, sx - 9, sy - 13, 18, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#063b22';
    ctx.fillRect(sx - 5, sy - 7, 10, 4);
    ctx.fillRect(sx - 5, sy + 1, 10, 4);
    text(ctx, 'FUEL', sx, sy + 28, 10, '#37e08a', 'center', true);
  }
}

export function drawShip(ctx, camera, ship, time, thrusting) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (thrusting) {
    const flick = 26 + Math.random() * 14;
    const fg = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 140, 40, 0.7)');
    fg.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe9f5';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(2, -5);
  ctx.lineTo(2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fb2ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a5a8a';
  ctx.fillRect(-12, -15, 8, 5);
  ctx.fillRect(-12, 10, 8, 5);
  ctx.restore();

  if (ship.scanPulse > 0) {
    const pr = (1 - ship.scanPulse) * 340;
    ctx.strokeStyle = `rgba(120, 220, 255, ${ship.scanPulse * 0.8})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, pr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(120, 220, 255, ${ship.scanPulse * 0.4})`;
    ctx.beginPath();
    ctx.arc(sx, sy, pr * 0.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (ship.shieldFlash > 0) {
    ctx.strokeStyle = `rgba(110, 200, 255, ${ship.shieldFlash})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawParticles(ctx, camera, particles) {
  for (const p of particles) {
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawFloaters(ctx, camera, floaters) {
  for (const f of floaters) {
    const sx = f.x - camera.x;
    const sy = f.y - camera.y;
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, sx, sy, 15, f.color, 'center', true);
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, state) {
  const { ship, cargo, credits, objectives, log, time } = state;
  panel(ctx, 16, 14, 420, 86, 0.93);
  text(ctx, 'STARLIGHT SALVAGE', 30, 34, 15, '#ffffff', 'left', true);
  text(ctx, 'Kepler’s Reach  ·  survey the system, recover the relics, come home', 30, 54, 11, '#9db8dd');
  text(ctx, `⏱ ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`, 30, 74, 12, '#cfe4ff', 'left', true);
  text(ctx, `SCORE ${state.score.toLocaleString('en-US')}`, 420, 74, 12, '#ffd76a', 'right', true);

  panel(ctx, 16, 110, 240, 132, 0.93);
  text(ctx, 'SHIP', 30, 128, 12, '#9db8dd', 'left', true);
  text(ctx, 'HULL', 30, 152, 12, '#ffffff');
  bar(ctx, 90, 144, 118, 12, ship.hull / ship.maxHull, ship.hull < 30 ? '#ff5d5d' : '#37e08a');
  text(ctx, `${Math.ceil(ship.hull)}`, 236, 152, 12, '#ffffff', 'right');
  text(ctx, 'FUEL', 30, 180, 12, '#ffffff');
  bar(ctx, 90, 172, 118, 12, ship.fuel / ship.maxFuel, '#ffb347');
  text(ctx, `${Math.ceil(ship.fuel)}`, 236, 180, 12, '#ffffff', 'right');
  text(ctx, 'CREDITS', 30, 208, 12, '#ffffff');
  text(ctx, `₡ ${credits.toLocaleString('en-US')}`, 90, 208, 13, '#ffd76a', 'left', true);
  text(ctx, `CARGO ${cargo.count}/${cargo.capacity}`, 30, 230, 11, '#9db8dd');

  panel(ctx, 16, 252, 240, 118, 0.93);
  text(ctx, 'CARGO HOLD', 30, 270, 12, '#9db8dd', 'left', true);
  const rows = [
    ['Titanium', cargo.titanium, '#c9d4e3'],
    ['Helium-3', cargo.helium, '#8fe3ff'],
    ['Bio Samples', cargo.bio, '#b6f09a'],
    ['Ice Crystals', cargo.ice, '#d8f6ff'],
    ['Rare Gas', cargo.gas, '#ffe1a1'],
    ['Relics', cargo.relics, '#ffd76a'],
  ];
  rows.forEach(([name, n, color], i) => {
    text(ctx, `⬢ ${name}`, 30, 292 + i * 15, 11, color);
    text(ctx, `${n}`, 236, 292 + i * 15, 11, '#ffffff', 'right', true);
  });

  panel(ctx, VIEW_W - 296, 14, 280, 172, 0.93);
  text(ctx, 'MISSION', VIEW_W - 282, 32, 12, '#9db8dd', 'left', true);
  objectives.forEach((o, i) => {
    const y = 56 + i * 30;
    ctx.fillStyle = o.done ? '#37e08a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W - 282, y, 7, 0, Math.PI * 2);
    ctx.fill();
    if (o.done) {
      ctx.strokeStyle = '#063b22';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(VIEW_W - 286, y);
      ctx.lineTo(VIEW_W - 283, y + 3);
      ctx.lineTo(VIEW_W - 278, y - 3);
      ctx.stroke();
    }
    text(ctx, o.label, VIEW_W - 268, y, 12, o.done ? '#9be8b6' : '#ffffff', 'left', o.done);
    text(ctx, o.progress, VIEW_W - 30, y, 12, '#ffd76a', 'right', true);
  });
  text(ctx, 'WASD fly · SPACE scan · E dock / collect', VIEW_W - 282, 150, 11, '#9db8dd');
  text(ctx, 'M mute · P pause', VIEW_W - 282, 168, 11, '#9db8dd');

  drawMinimap(ctx, state);

  panel(ctx, VIEW_W - 296, VIEW_H - 178, 280, 164, 0.93);
  text(ctx, 'DISCOVERY LOG', VIEW_W - 282, VIEW_H - 162, 12, '#9db8dd', 'left', true);
  const shown = log.slice(-6);
  ctx.font = '400 11px "Segoe UI", system-ui, sans-serif';
  shown.forEach((entry, i) => {
    const y = VIEW_H - 140 + i * 23;
    text(ctx, entry.time, VIEW_W - 282, y, 10, '#6f8ab5');
    text(ctx, fitText(ctx, entry.text, 196), VIEW_W - 236, y, 11, entry.color || '#dfe9f5');
  });
  if (log.length === 0) {
    text(ctx, 'Nothing found yet. Fly out and scan.', VIEW_W - 282, VIEW_H - 140, 11, '#6f8ab5');
  }
}

function drawMinimap(ctx, state) {
  const { system, ship, time } = state;
  const size = 150;
  const x0 = VIEW_W - size - 16;
  const y0 = 200;
  const scale = size / (SYSTEM_RADIUS * 2 + 800);
  panel(ctx, x0 - 8, y0 - 8, size + 16, size + 30, 0.93);
  text(ctx, 'STAR MAP', x0, y0 + size + 8, 11, '#9db8dd', 'left', true);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, size, size);
  ctx.clip();
  ctx.fillStyle = '#060a18';
  ctx.fillRect(x0, y0, size, size);
  const toMap = (wx, wy) => [x0 + size / 2 + wx * scale, y0 + size / 2 + wy * scale];
  ctx.fillStyle = '#ffb347';
  const [sunX, sunY] = toMap(0, 0);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const def of system.planets) {
    const p = planetAt(system, def, time);
    const [px, py] = toMap(p.x, p.y);
    ctx.fillStyle = p.scanned ? def.glow : def.color;
    ctx.beginPath();
    ctx.arc(px, py, p.scanned ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const st of system.stations) {
    const [sx, sy] = toMap(st.x, st.y);
    ctx.fillStyle = '#7fb2ff';
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
  }
  for (const r of system.relics) {
    if (r.collected) continue;
    const [rx, ry] = toMap(r.x, r.y);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const [hx, hy] = toMap(ship.x, ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(hx, hy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(hx, hy, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawToast(ctx, toast) {
  if (!toast || toast.life <= 0) return;
  ctx.globalAlpha = Math.min(1, toast.life);
  const w = Math.min(560, 40 + toast.text.length * 7.5);
  panel(ctx, (VIEW_W - w) / 2, 96, w, 40, 0.93);
  text(ctx, toast.text, VIEW_W / 2, 117, 14, toast.color || '#ffffff', 'center', true);
  ctx.globalAlpha = 1;
}

export function drawBanner(ctx, title, lines, accent = '#7fb2ff') {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, title, VIEW_W / 2, VIEW_H / 2 - 90, 46, '#ffffff', 'center', true);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 120, VIEW_H / 2 - 58);
  ctx.lineTo(VIEW_W / 2 + 120, VIEW_H / 2 - 58);
  ctx.stroke();
  lines.forEach((line, i) => {
    const item = typeof line === 'string' ? { text: line } : line;
    text(ctx, item.text, VIEW_W / 2, VIEW_H / 2 - 22 + i * 30, 16, item.color || '#dfe9f5', 'center', !!item.bold);
  });
}

function fitText(ctx, str, maxWidth) {
  if (ctx.measureText(str).width <= maxWidth) return str;
  let s = str;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) s = s.slice(0, -1);
  return `${s}…`;
}

export function drawStationMenu(ctx, state, buttons) {
  const station = state.dockedStation;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 430;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, station.name, VIEW_W / 2, y + 36, 24, '#ffffff', 'center', true);
  text(ctx, station.blurb, VIEW_W / 2, y + 64, 13, '#9db8dd', 'center');
  text(ctx, `CREDITS  ₡ ${state.credits.toLocaleString('en-US')}    CARGO ${state.cargo.count}/${state.cargo.capacity}`, VIEW_W / 2, y + 92, 13, '#ffd76a', 'center', true);
  text(ctx, `HULL ${Math.ceil(state.ship.hull)}/${state.ship.maxHull}    FUEL ${Math.ceil(state.ship.fuel)}/${state.ship.maxFuel}`, VIEW_W / 2, y + 116, 13, '#cfe4ff', 'center');

  buttons.forEach((b) => {
    const hover = b.hover;
    ctx.fillStyle = b.disabled ? 'rgba(255,255,255,0.08)' : hover ? 'rgba(127,178,255,0.35)' : 'rgba(127,178,255,0.16)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = b.disabled ? 'rgba(255,255,255,0.12)' : 'rgba(127,178,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 - 8, 14, b.disabled ? '#7d8aa5' : '#ffffff', 'center', true);
    text(ctx, b.sub, b.x + b.w / 2, b.y + b.h / 2 + 12, 11, b.disabled ? '#5d6a85' : '#9db8dd', 'center');
  });

  text(ctx, 'Click a service, or press E / Esc to undock and fly on.', VIEW_W / 2, y + h - 24, 12, '#9db8dd', 'center');
      }

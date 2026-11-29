// Everything the player sees: the lantern-market arena, the two fighters drawn
// as original vector characters, health bars, meter, banners and screens. The
// renderer never changes the world — it only paints what world.js holds.
import { FIELD, PALETTE, easeOutBack, easeOutCubic, easeOutElastic } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  // The ghost bar is a fraction 0..1, trailing behind the real health so a hit
  // reads as a drain rather than a jump.
  const ghost = [1, 1];

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
  }
  resize();
  window.addEventListener('resize', resize);

  // ---- arena ----

  function drawSky(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 4);
    // Moon with a soft halo.
    const mx = 1090;
    const my = 108;
    const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
    halo.addColorStop(0, 'rgba(253, 230, 138, 0.5)');
    halo.addColorStop(1, 'rgba(253, 230, 138, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(mx, my, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180, 140, 60, 0.5)';
    ctx.beginPath();
    ctx.arc(mx - 12, my - 8, 9, 0, Math.PI * 2);
    ctx.arc(mx + 14, my + 12, 6, 0, Math.PI * 2);
    ctx.fill();
    // Rooftops, far and near, with lit windows.
    ctx.fillStyle = PALETTE.roofFar;
    for (let i = 0; i < 7; i += 1) {
      const x = i * 190 - 20;
      ctx.fillRect(x, 300 + (i % 3) * 26, 170, FIELD.groundY - 300);
      ctx.beginPath();
      ctx.moveTo(x - 12, 300 + (i % 3) * 26);
      ctx.lineTo(x + 85, 262 + (i % 3) * 26);
      ctx.lineTo(x + 182, 300 + (i % 3) * 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
    for (let i = 0; i < 12; i += 1) {
      const x = 40 + i * 103;
      const y = 360 + ((i * 37) % 90);
      ctx.fillRect(x, y, 12, 16);
    }
    ctx.fillStyle = PALETTE.roofNear;
    ctx.fillRect(0, 470, 190, FIELD.groundY - 470);
    ctx.fillRect(1090, 452, 190, FIELD.groundY - 452);
    ctx.beginPath();
    ctx.moveTo(-10, 470);
    ctx.lineTo(95, 432);
    ctx.lineTo(200, 470);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1080, 452);
    ctx.lineTo(1185, 414);
    ctx.lineTo(1290, 452);
    ctx.closePath();
    ctx.fill();
  }

  function drawLantern(x, y, r, colour, sway, time) {
    const sx = x + Math.sin(time * 1.1 + sway) * 5;
    ctx.strokeStyle = 'rgba(20, 10, 30, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, y - 46);
    ctx.lineTo(sx, y - r);
    ctx.stroke();
    const glow = ctx.createRadialGradient(sx, y, 2, sx, y, r * 3.2);
    glow.addColorStop(0, PALETTE.lanternGlow);
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(sx, y, r * 0.78, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(sx - r * 0.25, y - r * 0.35, r * 0.22, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(sx - r * 0.3, y - r - 6, r * 0.6, 6);
    ctx.fillRect(sx - r * 0.3, y + r, r * 0.6, 6);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(sx - 1.5, y + r + 6, 3, 12);
  }

  function drawLanternStrings(time) {
    ctx.strokeStyle = 'rgba(20, 10, 30, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.quadraticCurveTo(320, 170, 640, 108);
    ctx.quadraticCurveTo(960, 46, 1280, 120);
    ctx.stroke();
    const spots = [120, 260, 400, 560, 720, 880, 1040, 1180];
    spots.forEach((x, i) => {
      const y = 96 + Math.sin((x / 1280) * Math.PI) * 46 + (i % 2) * 8;
      drawLantern(x, y + 18, i % 3 === 0 ? 26 : 20, i % 3 === 0 ? PALETTE.lanternRed : PALETTE.lanternGold, i * 1.7, time);
    });
  }

  function drawStalls() {
    // Left stall: folded silks. Right stall: clay pots.
    ctx.fillStyle = PALETTE.stall;
    ctx.fillRect(28, 540, 150, 96);
    ctx.fillStyle = PALETTE.stallRoof;
    ctx.beginPath();
    ctx.moveTo(16, 544);
    ctx.lineTo(103, 500);
    ctx.lineTo(190, 544);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(44, 516, 34, 22);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(86, 512, 34, 26);
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(128, 518, 30, 20);
    ctx.fillStyle = PALETTE.stall;
    ctx.fillRect(1102, 548, 150, 88);
    ctx.fillStyle = PALETTE.stallRoof;
    ctx.beginPath();
    ctx.moveTo(1090, 552);
    ctx.lineTo(1177, 508);
    ctx.lineTo(1264, 552);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(1130, 532, 16, 0, Math.PI * 2);
    ctx.arc(1178, 526, 19, 0, Math.PI * 2);
    ctx.arc(1226, 534, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGround(time) {
    const g = ctx.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
    g.addColorStop(0, '#3d2547');
    g.addColorStop(1, '#1c1230');
    ctx.fillStyle = g;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.strokeStyle = PALETTE.groundLine;
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i += 1) {
      const y = FIELD.groundY + 10 + i * 9;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(74, 44, 77, 0.6)';
    for (let i = 0; i < 14; i += 1) {
      const x = ((i * 97 + 40) % 1280);
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY);
      ctx.lineTo(x + 26, FIELD.height);
      ctx.stroke();
    }
    // Warm pools of lantern light on the stones.
    const pool = ctx.createRadialGradient(640, FIELD.groundY + 40, 4, 640, FIELD.groundY + 40, 420);
    pool.addColorStop(0, 'rgba(245, 158, 11, 0.14)');
    pool.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(200, FIELD.groundY, 880, FIELD.height - FIELD.groundY);
  }

  // ---- fighters ----

  function limb(x1, y1, x2, y2, width, colour) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawKestrel(f, time) {
    const d = f.def;
    const dir = f.facing;
    const bob = f.state === 'idle' ? Math.sin(time * 3 + f.x) * 3 : 0;
    const walkSwing = f.state === 'walk' ? Math.sin(f.stateTime * 0.45) * 14 : 0;
    const squashY = f.squash > 0 ? 1 - f.squash * 0.03 : 1;
    const squashX = f.squash > 0 ? 1 + f.squash * 0.03 : 1;
    const lean = f.state === 'hit' ? -0.22 * dir : f.state === 'attack' ? 0.16 * dir : 0;
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    ctx.scale(dir * squashX, squashY);
    ctx.rotate(lean);
    if (f.flash > 0 && f.flash % 2 === 0) ctx.globalAlpha = 0.55;
    const legSwing = f.state === 'walk' ? walkSwing : 0;
    // Legs.
    limb(-8, -52, -12 + legSwing, 0, 7, d.dark);
    limb(8, -52, 12 - legSwing, 0, 7, d.dark);
    // Tail feathers.
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.moveTo(-14, -58);
    ctx.lineTo(-44, -34);
    ctx.lineTo(-40, -26);
    ctx.lineTo(-16, -44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-14, -52);
    ctx.lineTo(-38, -28);
    ctx.lineTo(-32, -24);
    ctx.lineTo(-14, -40);
    ctx.closePath();
    ctx.fill();
    // Body: a swift teal torso.
    ctx.fillStyle = d.colour;
    ctx.beginPath();
    ctx.ellipse(0, -82, 26, 34, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.light;
    ctx.beginPath();
    ctx.ellipse(8, -78, 14, 24, 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Head with crest and gold beak.
    ctx.fillStyle = d.colour;
    ctx.beginPath();
    ctx.arc(6, -122, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(2, -138);
    ctx.lineTo(-12, -152);
    ctx.lineTo(10, -134);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24, -124);
    ctx.lineTo(40, -118);
    ctx.lineTo(24, -114);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(12, -126, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // Wings: the fighting arms.
    if (f.state === 'block') {
      limb(-4, -96, 26, -84, 10, d.dark);
      limb(2, -92, 30, -70, 10, d.dark);
    } else if (f.state === 'attack' && f.attack === 'light') {
      const ext = easeOutCubic(Math.min(1, f.stateTime / 5)) * 46;
      limb(6, -96, 26 + ext, -96, 11, d.colour);
      limb(6, -96, 26 + ext, -96, 5, d.light);
    } else if (f.state === 'attack' && f.attack === 'heavy') {
      const wind = f.stateTime < 11 ? -f.stateTime * 3 : 52 - (f.stateTime - 11) * 2;
      limb(6, -96, 26 + wind, -118, 12, d.colour);
      limb(6, -96, 26 + wind, -118, 5, d.accent);
    } else if (f.state === 'attack' && f.attack === 'special') {
      limb(4, -96, 34, -128, 10, d.colour);
      limb(0, -92, 30, -118, 10, d.accent);
    } else if (f.state === 'win') {
      const pump = Math.sin(f.stateTime * 0.2) * 8;
      limb(6, -96, 30, -140 + pump, 10, d.colour);
      limb(2, -92, 26, -70, 10, d.dark);
    } else {
      const guard = Math.sin(time * 2.4 + f.x) * 3;
      limb(4, -96, 26, -88 + guard, 10, d.colour);
      limb(0, -92, 24, -72 - guard, 10, d.dark);
    }
    ctx.restore();
  }

  function drawBram(f, time) {
    const d = f.def;
    const dir = f.facing;
    const bob = f.state === 'idle' ? Math.sin(time * 2.2 + 2) * 2 : 0;
    const walkSwing = f.state === 'walk' ? Math.sin(f.stateTime * 0.35) * 10 : 0;
    const squashY = f.squash > 0 ? 1 - f.squash * 0.025 : 1;
    const squashX = f.squash > 0 ? 1 + f.squash * 0.025 : 1;
    const lean = f.state === 'hit' ? -0.18 * dir : f.state === 'attack' ? 0.2 * dir : 0;
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    ctx.scale(dir * squashX, squashY);
    ctx.rotate(lean);
    if (f.flash > 0 && f.flash % 2 === 0) ctx.globalAlpha = 0.55;
    // Legs: short, planted.
    limb(-14, -48, -18 + walkSwing, 0, 11, d.dark);
    limb(14, -48, 18 - walkSwing, 0, 11, d.dark);
    // Body: a broad orange torso with a pale belly.
    ctx.fillStyle = d.colour;
    ctx.beginPath();
    ctx.ellipse(0, -78, 38, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.light;
    ctx.beginPath();
    ctx.ellipse(10, -70, 22, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head with the badger's pale stripe.
    ctx.fillStyle = d.colour;
    ctx.beginPath();
    ctx.arc(4, -126, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(4, -128, 7, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.arc(-12, -140, 6, 0, Math.PI * 2);
    ctx.arc(20, -140, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(10, -128, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.ellipse(14, -108, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Arms: paws, and a smith's hammer on the heavy swing.
    if (f.state === 'block') {
      limb(-6, -92, 30, -80, 13, d.dark);
      limb(4, -88, 34, -64, 13, d.dark);
    } else if (f.state === 'attack' && f.attack === 'light') {
      const ext = easeOutCubic(Math.min(1, f.stateTime / 7)) * 40;
      limb(8, -92, 30 + ext, -92, 13, d.colour);
    } else if (f.state === 'attack' && f.attack === 'heavy') {
      const swing = f.stateTime < 16 ? -f.stateTime * 4 : 58 - (f.stateTime - 16) * 2.5;
      limb(8, -92, 30 + swing, -130, 13, d.colour);
      // Hammer head at the end of the swing.
      ctx.fillStyle = '#78716c';
      ctx.fillRect(22 + swing, -152, 26, 18);
      ctx.fillStyle = '#57534e';
      ctx.fillRect(22 + swing, -134, 26, 6);
    } else if (f.state === 'attack' && f.attack === 'special') {
      limb(6, -92, 34, -60, 13, d.colour);
      limb(0, -88, 30, -52, 13, d.accent);
    } else if (f.state === 'win') {
      const pump = Math.sin(f.stateTime * 0.18) * 8;
      limb(8, -92, 32, -138 + pump, 13, d.colour);
      limb(2, -88, 28, -66, 13, d.dark);
    } else {
      const guard = Math.sin(time * 2 + f.x) * 3;
      limb(6, -92, 30, -84 + guard, 13, d.colour);
      limb(2, -88, 28, -68 - guard, 13, d.dark);
    }
    ctx.restore();
  }

  function drawFighter(f, time) {
    if (f.state === 'ko') {
      // Lying flat on the stones, eyes closed, a little dust ring.
      ctx.save();
      ctx.translate(f.x, f.y - 12);
      ctx.scale(f.facing, 1);
      ctx.fillStyle = f.def.dark;
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.def.colour;
      ctx.beginPath();
      ctx.ellipse(6, -8, 40, 16, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(48, -14, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(42, -18);
      ctx.lineTo(50, -10);
      ctx.moveTo(50, -18);
      ctx.lineTo(42, -10);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (f.state === 'jump') {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 4, 34, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (f.def.id === 'kestrel') drawKestrel(f, time);
    else drawBram(f, time);
    // A block shimmer in front of the fighter.
    if (f.state === 'block') {
      ctx.save();
      ctx.globalAlpha = 0.35 + Math.sin(time * 8) * 0.08;
      ctx.fillStyle = '#93c5fd';
      const bx = f.x + f.facing * (f.def.width / 2 + 8);
      ctx.fillRect(bx - 4, f.y - f.def.height - 4, 8, f.def.height + 8);
      ctx.restore();
    }
  }

  function drawProjectile(p, time) {
    ctx.save();
    if (p.kind === 'gale') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.vx > 0 ? -0.3 : Math.PI + 0.3);
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.quadraticCurveTo(0, -22, -24, -6);
      ctx.quadraticCurveTo(0, 0, -24, 6);
      ctx.quadraticCurveTo(0, 22, 24, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(153, 246, 228, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-30, -4);
      ctx.lineTo(-44, -4);
      ctx.moveTo(-30, 4);
      ctx.lineTo(-40, 4);
      ctx.stroke();
    } else {
      ctx.translate(p.x, p.y);
      ctx.fillStyle = '#f97316';
      for (let i = 0; i < 3; i += 1) {
        const s = 12 - i * 3;
        ctx.beginPath();
        ctx.moveTo(-s + i * 8, 10);
        ctx.lineTo(-s + i * 8 + 6, -14 - i * 4);
        ctx.lineTo(-s + i * 8 + 14, 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, -8, 5 + Math.sin(time * 12) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const t = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, t);
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = p.size * 0.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
        ctx.fillStyle = '#fff7ed';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const e of state.embers) {
      const t = 1 - e.life / e.maxLife;
      const flicker = 0.5 + Math.sin(state.time * 6 + e.x) * 0.3;
      ctx.save();
      ctx.globalAlpha = Math.max(0, t) * flicker;
      ctx.fillStyle = e.hue;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- HUD ----

  function healthColour(h) {
    return h > 55 ? PALETTE.healthFull : h > 25 ? PALETTE.healthMid : PALETTE.healthLow;
  }

  function drawHealthBar(x, y, w, h, frac, ghostFrac, flip, name, title, colour) {
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
    const ghostW = w * ghostFrac;
    const fullW = w * frac;
    ctx.fillStyle = PALETTE.healthGhost;
    if (flip) ctx.fillRect(x + w - ghostW, y, ghostW, h);
    else ctx.fillRect(x, y, ghostW, h);
    ctx.fillStyle = colour;
    if (flip) ctx.fillRect(x + w - fullW, y, fullW, h);
    else ctx.fillRect(x, y, fullW, h);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 24px ' + '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(name, flip ? x + w : x, y + h + 30);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(title, flip ? x + w : x, y + h + 50);
    ctx.restore();
  }

  function drawMeter(x, y, w, frac, flip, full) {
    ctx.save();
    ctx.fillStyle = 'rgba(12, 8, 24, 0.85)';
    ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = full ? PALETTE.meterFull : PALETTE.meter;
    const fw = w * frac;
    if (flip) ctx.fillRect(x + w - fw, y, fw, 10);
    else ctx.fillRect(x, y, fw, 10);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 9);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 12px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(full ? 'SPECIAL READY' : 'METER', flip ? x + w : x, y + 26);
    ctx.restore();
  }

  function drawPips(cx, y, won, colour) {
    for (let i = 0; i < 2; i += 1) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx + (i - 0.5) * 26, y, 9, 0, Math.PI * 2);
      if (i < won) {
        ctx.fillStyle = colour;
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.muted;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawHud(state, screen) {
    const [a, b] = state.fighters;
    for (let i = 0; i < 2; i += 1) {
      const f = state.fighters[i];
      const h = f.health / 100;
      if (h < ghost[i]) ghost[i] = Math.max(h, ghost[i] - 0.004);
      else ghost[i] = h;
    }
    drawHealthBar(36, 26, 480, 26, a.health / 100, ghost[0], false, a.def.name, a.def.title, healthColour(a.health));
    drawHealthBar(764, 26, 480, 26, b.health / 100, ghost[1], true, b.def.name, b.def.title, healthColour(b.health));
    // The meter sits under the name and title lines, clear of them and of the
    // round pips in the middle.
    drawMeter(36, 112, 220, a.meter / 100, false, a.meter >= 50);
    drawMeter(1024, 112, 220, b.meter / 100, true, b.meter >= 50);
    // Timer in the middle.
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.arc(640, 44, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = state.timer <= 10 && state.phase === 'fight' ? PALETTE.ko : PALETTE.text;
    ctx.font = 'bold 30px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(state.timer), 640, 46);
    ctx.restore();
    drawPips(560, 96, a.roundsWon, a.def.colour);
    drawPips(720, 96, b.roundsWon, b.def.colour);
    ctx.save();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 14px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`ROUND ${state.round}  ·  FIRST TO 2`, 640, 122);
    ctx.restore();
    if (state.phase === 'matchEnd') {
      ctx.save();
      ctx.fillStyle = 'rgba(12, 8, 24, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.restore();
    }
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const t = Math.min(1, state.bannerTime / 0.35);
    const scale = easeOutBack(t);
    const fade = state.bannerTime > 1.6 ? Math.max(0, 1 - (state.bannerTime - 1.6) / 0.5) : 1;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    ctx.globalAlpha = fade;
    ctx.font = 'bold 92px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(12, 8, 24, 0.9)';
    const text = state.banner;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = state.banner === 'K.O.!' ? PALETTE.ko : state.banner.includes('WINS') ? PALETTE.meterFull : PALETTE.text;
    ctx.fillText(text, 0, 0);
    ctx.restore();
    if (state.phase === 'matchEnd' && state.bannerTime > 0.6) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (state.bannerTime - 0.6) / 0.4);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '22px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press R or click for a rematch', 640, 400);
      ctx.restore();
    }
  }

  // ---- screens ----

  function drawTitle(state) {
    ctx.save();
    ctx.fillStyle = 'rgba(12, 8, 24, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const bob = Math.sin(state.time * 1.5) * 6;
    ctx.translate(0, bob);
    ctx.font = 'bold 96px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(12, 8, 24, 0.95)';
    ctx.strokeText('LANTERN CLASH', 640, 170);
    const grad = ctx.createLinearGradient(0, 110, 0, 230);
    grad.addColorStop(0, '#fde68a');
    grad.addColorStop(0.5, '#f59e0b');
    grad.addColorStop(1, '#ef4444');
    ctx.fillStyle = grad;
    ctx.fillText('LANTERN CLASH', 640, 170);
    ctx.font = '24px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Two fighters. One lantern-lit street. Best of three rounds.', 640, 240);
    ctx.restore();
    const pulse = 0.65 + Math.sin(state.time * 3) * 0.35;
    ctx.save();
    ctx.globalAlpha = pulse;
    // A dark pill behind the prompt so it reads cleanly over the fighters.
    const prompt = 'PRESS ENTER OR CLICK TO FIGHT';
    ctx.font = 'bold 30px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    const pw = ctx.measureText(prompt).width;
    ctx.fillStyle = 'rgba(12, 8, 24, 0.72)';
    ctx.beginPath();
    ctx.roundRect(640 - pw / 2 - 22, 534, pw + 44, 52, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.meterFull;
    ctx.textAlign = 'center';
    ctx.fillText(prompt, 640, 570);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(240, 600, 800, 92);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(240, 600, 800, 92);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('P1  KESTREL — A/D move · W jump · S block · F jab · G heavy · H Gale Slash', 264, 632);
    ctx.fillText('P2  BRAM — ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / Quake Slam', 264, 664);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.fillText('P pause · M mute · Special moves cost 50 meter · Blocking stops jabs, not specials', 264, 684);
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(12, 8, 24, 0.65)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 64px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', 640, 330);
    ctx.font = '22px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press P to keep fighting', 640, 400);
    ctx.restore();
  }

  function draw(state, screen, time) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#11141b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    fit();
    if (state.shake > 0.5) {
      const s = state.shake;
      ctx.translate((Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s);
    }
    drawSky(time);
    drawLanternStrings(time);
    drawStalls();
    drawGround(time);
    if (screen !== SCREEN_TITLE) {
      for (const f of state.fighters) drawFighter(f, time);
      for (const p of state.projectiles) drawProjectile(p, time);
    } else {
      // The title shows both fighters facing off, idle in the street.
      const [a, b] = state.fighters;
      const fa = { ...a, x: 470, facing: 1, state: 'idle', stateTime: 0 };
      const fb = { ...b, x: 810, facing: -1, state: 'idle', stateTime: 0 };
      drawFighter(fa, time);
      drawFighter(fb, time);
      ctx.save();
      ctx.font = 'bold 44px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('VS', 640, 470);
      ctx.restore();
    }
    drawParticles(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else drawHud(state, screen);
    drawBanner(state);
    if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw, resize };
}

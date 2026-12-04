/**
 * SHIFT//ECHO — procedural architectural renderer.
 * Canvas 2D. No external assets. Read-only consumption of Game state.
 */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

function hash(x, y, s = 0) {
  let h = x * 374761393 + y * 668265263 + s * 1442695041;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.dpr = 1;
    this.w = 0;
    this.h = 0;
    this.t = 0;
    this.effects = [];
    this.dust = [];
    this.visual = { x: game.player.x, y: game.player.y, ex: game.echo.x, ey: game.echo.y, facing: 'down' };
    this.guide = null;
    this.lastLevel = -1;
    this.lastMoves = 0;
    this.resize();
    this._seedDust();
    window.addEventListener('resize', () => this.resize());
  }

  setGame(game) {
    this.game = game;
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._layout();
    this._seedDust();
  }

  _layout() {
    const g = this.game;
    const padX = Math.max(28, this.w * 0.09);
    const top = Math.max(86, this.h * 0.135);
    const bottom = Math.max(78, this.h * 0.145);
    const areas = [];
    if (!g) return;
    const tw = (this.w - padX * 2) / g.width;
    const th = (this.h - top - bottom) / g.height;
    const tile = Math.min(tw, th, 92);
    this.tile = Math.max(30, tile);
    this.ox = (this.w - g.width * this.tile) / 2;
    this.oy = top + Math.max(0, (this.h - top - bottom - g.height * this.tile) / 2);
    this.roomW = g.width * this.tile;
    this.roomH = g.height * this.tile;
  }

  _seedDust() {
    this.dust = [];
    const n = Math.round((this.w * this.h) / 38000);
    for (let i = 0; i < n; i++) {
      this.dust.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        r: 0.4 + Math.random() * 1.4,
        vy: -2 - Math.random() * 6,
        vx: (Math.random() - 0.5) * 3,
        a: 0.05 + Math.random() * 0.14,
        p: Math.random() * TAU,
      });
    }
  }

  effect(type, data = {}) {
    this.effects.push({ type, t: 0, life: 1, ...data });
  }

  tileCenter(x, y) {
    return { x: this.ox + (x + 0.5) * this.tile, y: this.oy + (y + 0.5) * this.tile };
  }

  update(dt) {
    this.t += dt;
    const g = this.game;
    if (!g) return;
    if (this.lastLevel !== g.levelIndex) {
      this.lastLevel = g.levelIndex;
      this._layout();
      this.visual.x = g.player.x;
      this.visual.y = g.player.y;
      this.visual.ex = g.echo.x;
      this.visual.ey = g.echo.y;
    }
    const k = 1 - Math.pow(0.0005, dt);
    this.visual.x = lerp(this.visual.x, g.player.x, k);
    this.visual.y = lerp(this.visual.y, g.player.y, k);
    this.visual.ex = lerp(this.visual.ex, g.echo.x, k * 0.75);
    this.visual.ey = lerp(this.visual.ey, g.echo.y, k * 0.75);
    this.visual.facing = g.player.facing;
    for (const e of this.effects) e.t += dt;
    this.effects = this.effects.filter((e) => e.t < e.life);
    for (const d of this.dust) {
      d.y += d.vy * dt;
      d.x += Math.sin(this.t * 0.4 + d.p) * 2 * dt + d.vx * dt;
      if (d.y < -10) { d.y = this.h + 10; d.x = Math.random() * this.w; }
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    this._backdrop();
    if (this.game) {
      this._planShadow();
      this._echoUnderlay();
      this._materialFloor();
      this._materialWalls();
      this._doors();
      this._echoOverlay();
      this._plates();
      this._glyphs();
      this._fragments();
      this._exit();
      this._route();
      this._echoFigure();
      this._player();
      this._particles();
      this._guideMarkers();
      this._effects();
      this._roomFrame();
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._dustLayer();
    this._vignette();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _backdrop() {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, this.w, this.h);
    g.addColorStop(0, '#f0e7d6');
    g.addColorStop(0.52, '#e9dec9');
    g.addColorStop(1, '#ddceb3');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);

    // architectural blueprint field
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = 'rgba(29,35,42,0.07)';
    ctx.lineWidth = 1;
    const stepW = 78;
    const drift = (this.t * 2.2) % stepW;
    for (let x = -stepW + drift; x < this.w + stepW; x += stepW) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.h); ctx.stroke();
    }
    for (let y = 0; y < this.h + stepW; y += stepW) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.w, y); ctx.stroke();
    }
    // faint floor plan fragments
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = 'rgba(29,35,42,0.14)';
    const cx = this.w * 0.16, cy = this.h * 0.7;
    ctx.beginPath();
    ctx.rect(cx, cy, this.w * 0.16, this.h * 0.18);
    ctx.rect(cx + 30, cy + 30, this.w * 0.09, this.h * 0.1);
    ctx.moveTo(cx, cy + this.h * 0.18); ctx.lineTo(cx + this.w * 0.16, cy + this.h * 0.18);
    ctx.stroke();
    ctx.restore();

    // room numeral watermark
    if (this.game) {
      const lv = this.game.level;
      ctx.save();
      ctx.globalAlpha = 0.055;
      ctx.fillStyle = '#1d232a';
      ctx.font = `italic 400 ${Math.min(this.h * 0.52, 560)}px "Iowan Old Style", Palatino, Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(lv.numeral, this.w * 0.025, this.h * 0.9);
      ctx.restore();
    }
  }

  _planShadow() {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(16, 22);
    ctx.fillStyle = 'rgba(38, 32, 23, 0.10)';
    ctx.beginPath();
    ctx.rect(this.ox, this.oy, this.roomW, this.roomH);
    ctx.fill();
    ctx.restore();

    // echo plan ghost, offset out of the room
    ctx.save();
    ctx.translate(10, 13);
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#1c3450';
    ctx.beginPath();
    ctx.rect(this.ox, this.oy, this.roomW, this.roomH);
    ctx.fill();
    ctx.strokeStyle = '#7fd7dc';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  _echoUnderlay() {
    const g = this.game;
    const ctx = this.ctx;
    const ts = this.tile;
    ctx.save();
    // deep plane beneath the room
    const grad = ctx.createLinearGradient(this.ox, this.oy, this.ox + this.roomW, this.oy + this.roomH);
    grad.addColorStop(0, 'rgba(19, 32, 51, 0.92)');
    grad.addColorStop(1, 'rgba(25, 45, 66, 0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(this.ox + 5, this.oy + 7, this.roomW, this.roomH);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = 'rgba(143,230,226,0.28)';
    ctx.lineWidth = 1;
    for (let x = 1; x < g.width; x++) {
      ctx.beginPath();
      ctx.moveTo(this.ox + 5 + x * ts, this.oy + 7);
      ctx.lineTo(this.ox + 5 + x * ts, this.oy + 7 + this.roomH);
      ctx.stroke();
    }
    for (let y = 1; y < g.height; y++) {
      ctx.beginPath();
      ctx.moveTo(this.ox + 5, this.oy + 7 + y * ts);
      ctx.lineTo(this.ox + 5 + this.roomW, this.oy + 7 + y * ts);
      ctx.stroke();
    }
    ctx.restore();
  }

  _materialFloor() {
    const g = this.game;
    const ctx = this.ctx;
    const ts = this.tile;
    ctx.save();
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        const ch = g.materialMap[y][x];
        if (ch === '#') continue;
        const n = hash(x, y, 7);
        const n2 = hash(x, y, 11);
        const base = 226 + Math.round(n * 14) - 6;
        ctx.fillStyle = `rgb(${base + 8}, ${base - 2}, ${base - 26})`;
        ctx.fillRect(this.ox + x * ts, this.oy + y * ts, ts + 0.5, ts + 0.5);
        // tile inlay / wear
        if (n2 > 0.82) {
          ctx.fillStyle = 'rgba(120, 102, 78, 0.10)';
          ctx.fillRect(this.ox + x * ts + ts * 0.16, this.oy + y * ts + ts * 0.16, ts * 0.68, ts * 0.68);
        }
        if (n > 0.9) {
          ctx.strokeStyle = 'rgba(70, 60, 44, 0.12)';
          ctx.lineWidth = 1;
          const cx = this.ox + x * ts + ts * 0.3;
          const cy = this.oy + y * ts + ts * 0.62;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + ts * 0.16, cy - ts * 0.12);
          ctx.lineTo(cx + ts * 0.28, cy + ts * 0.06);
          ctx.stroke();
        }
        // fine grout
        ctx.strokeStyle = 'rgba(88, 74, 54, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.ox + x * ts + 0.5, this.oy + y * ts + 0.5, ts - 1, ts - 1);
      }
    }
    // ambient occlusion along wall bases
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        if (g.materialMap[y][x] === '#') continue;
        const px = this.ox + x * ts;
        const py = this.oy + y * ts;
        if (g.materialMap[y - 1]?.[x] === '#') {
          const grad = ctx.createLinearGradient(0, py, 0, py + ts * 0.28);
          grad.addColorStop(0, 'rgba(55,45,32,0.20)');
          grad.addColorStop(1, 'rgba(55,45,32,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(px, py, ts, ts * 0.28);
        }
        if (g.materialMap[y]?.[x - 1] === '#') {
          const grad = ctx.createLinearGradient(px, 0, px + ts * 0.24, 0);
          grad.addColorStop(0, 'rgba(55,45,32,0.17)');
          grad.addColorStop(1, 'rgba(55,45,32,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(px, py, ts * 0.24, ts);
        }
      }
    }
    // anchor medallion — where memory begins
    if (g.anchor) {
      const ac = this.tileCenter(g.anchor.x, g.anchor.y);
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = '#8d7a5c';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(ac.x, ac.y, ts * 0.3, 0, TAU); ctx.stroke();
      ctx.setLineDash([2, 5]);
      ctx.beginPath(); ctx.arc(ac.x, ac.y, ts * 0.2, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#8d7a5c';
      ctx.beginPath(); ctx.arc(ac.x, ac.y, 1.4, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // central light pool
    const rx = this.ox + this.roomW / 2;
    const ry = this.oy + this.roomH / 2;
    const light = ctx.createRadialGradient(rx, ry, 0, rx, ry, this.roomW * 0.62);
    light.addColorStop(0, 'rgba(255, 246, 222, 0.22)');
    light.addColorStop(1, 'rgba(255, 246, 222, 0)');
    ctx.fillStyle = light;
    ctx.fillRect(this.ox, this.oy, this.roomW, this.roomH);
    ctx.restore();
  }

  _materialWalls() {
    const g = this.game;
    const ctx = this.ctx;
    const ts = this.tile;
    ctx.save();
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        if (g.materialMap[y][x] !== '#') continue;
        const px = this.ox + x * ts;
        const py = this.oy + y * ts;
        const isBorder = x === 0 || y === 0 || x === g.width - 1 || y === g.height - 1;
        const n = hash(x, y, 3);
        // drop shadow
        ctx.fillStyle = 'rgba(30, 26, 20, 0.16)';
        ctx.fillRect(px + 5, py + 7, ts, ts);
        // slab
        ctx.fillStyle = isBorder ? '#22282e' : '#2a3037';
        ctx.fillRect(px, py, ts, ts);
        // stone texture bands
        ctx.fillStyle = `rgba(255,255,255,${0.02 + n * 0.025})`;
        ctx.fillRect(px + 2, py + 2, ts - 4, Math.max(3, ts * 0.1));
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(px + 2, py + ts - 6, ts - 4, 4);
        // top edge highlight
        ctx.strokeStyle = 'rgba(239,230,212,0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 1.5, py + 1.5, ts - 3, ts - 3);
        // carved mark on some interior blocks
        if (!isBorder && n > 0.55) {
          ctx.strokeStyle = 'rgba(143,230,226,0.10)';
          ctx.beginPath();
          const cx = px + ts * 0.5;
          const cy = py + ts * 0.5;
          const s = ts * 0.11;
          ctx.moveTo(cx - s, cy);
          ctx.lineTo(cx, cy - s);
          ctx.lineTo(cx + s, cy);
          ctx.lineTo(cx, cy + s);
          ctx.closePath();
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  _doors() {
    const g = this.game;
    const ctx = this.ctx;
    const ts = this.tile;
    for (const d of g.doors) {
      const px = this.ox + d.x * ts;
      const py = this.oy + d.y * ts;
      const open = d.anim;
      ctx.save();
      // clip sliding leaves to the doorway
      ctx.beginPath();
      ctx.rect(px, py, ts, ts);
      ctx.clip();
      // jamb shadow
      ctx.fillStyle = 'rgba(30,26,20,0.22)';
      ctx.fillRect(px + 4, py + 5, ts, ts);
      // floor revealed
      const n = hash(d.x, d.y, 2);
      ctx.fillStyle = `rgb(${218 + n * 10}, ${207 + n * 8}, ${184 + n * 8})`;
      ctx.fillRect(px, py, ts, ts);
      // leaves slide apart
      const leafW = ts * 0.5;
      const slide = open * ts * 0.48;
      const leafGrad = ctx.createLinearGradient(px, py, px, py + ts);
      leafGrad.addColorStop(0, '#3a3f43');
      leafGrad.addColorStop(0.5, '#2b3035');
      leafGrad.addColorStop(1, '#23282d');
      ctx.fillStyle = leafGrad;
      ctx.fillRect(px - slide, py + 1, leafW, ts - 2);
      ctx.fillRect(px + ts - leafW + slide, py + 1, leafW, ts - 2);
      // brass seam
      if (open < 0.9) {
        ctx.globalAlpha = 1 - open;
        ctx.fillStyle = 'rgba(185,138,75,0.85)';
        ctx.fillRect(px + ts / 2 - 1, py + ts * 0.2, 2, ts * 0.6);
        ctx.fillStyle = 'rgba(143,230,226,0.5)';
        ctx.fillRect(px + ts * 0.5 - 3, py + ts * 0.32, 6, ts * 0.36);
      }
      // lintel
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#1d232a';
      ctx.fillRect(px, py - 2, ts, 3);
      ctx.fillStyle = 'rgba(185,138,75,0.55)';
      ctx.fillRect(px + ts * 0.2, py - 1, ts * 0.6, 1);
      ctx.restore();
    }
  }

  _echoOverlay() {
    const g = this.game;
    const ctx = this.ctx;
    const ts = this.tile;
    ctx.save();
    // echo walls occupying material-open tiles
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        if (g.echoMap[y][x] !== '#') continue;
        if (g.materialMap[y][x] === '#') continue;
        const px = this.ox + x * ts;
        const py = this.oy + y * ts;
        ctx.fillStyle = 'rgba(24, 54, 82, 0.52)';
        ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);
        ctx.strokeStyle = 'rgba(143, 230, 226, 0.62)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 3.5, py + 3.5, ts - 7, ts - 7);
        // internal hatching
        ctx.strokeStyle = 'rgba(143, 230, 226, 0.13)';
        for (let i = 1; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(px + 5, py + (ts / 3) * i + 3);
          ctx.lineTo(px + ts - 5, py + (ts / 3) * i + 3);
          ctx.stroke();
        }
      }
    }
    // echo-specific floor markings
    ctx.globalAlpha = 0.35;
    for (let y = 1; y < g.height - 1; y += 2) {
      for (let x = 1; x < g.width - 1; x += 2) {
        if (g.echoMap[y][x] === '#' || g.materialMap[y][x] === '#') continue;
        ctx.fillStyle = 'rgba(143,230,226,0.5)';
        ctx.fillRect(this.ox + x * ts + ts * 0.5 - 1, this.oy + y * ts + ts * 0.5 - 1, 2, 2);
      }
    }
    ctx.restore();
  }

  _plates() {
    const g = this.game;
    const ctx = this.ctx;
    const ts = this.tile;
    for (const p of g.plates) {
      const c = this.tileCenter(p.x, p.y);
      const r = ts * 0.27;
      const echo = p.reality === 'echo';
      const col = echo ? '#6fd6da' : '#b98a4b';
      const hot = echo ? '#b8fbf7' : '#efc98d';
      ctx.save();
      // recessed stone
      ctx.fillStyle = 'rgba(60, 50, 36, 0.18)';
      ctx.beginPath();
      ctx.arc(c.x + 1, c.y + 2, r + 4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = p.pressed ? 'rgba(255,255,255,0.16)' : 'rgba(255,249,235,0.10)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, r + 3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.globalAlpha = p.pressed ? 1 : 0.6;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(c.x, c.y, r * 0.62, 0, TAU);
      ctx.stroke();
      // glyph mark
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - r * 0.34);
      ctx.lineTo(c.x + r * 0.32, c.y);
      ctx.lineTo(c.x, c.y + r * 0.34);
      ctx.lineTo(c.x - r * 0.32, c.y);
      ctx.closePath();
      ctx.stroke();
      if (p.pressed) {
        const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 2.2);
        glow.addColorStop(0, echo ? 'rgba(143,230,226,0.42)' : 'rgba(224,180,119,0.46)');
        glow.addColorStop(1, 'rgba(224,180,119,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r * 2.2, 0, TAU);
        ctx.fill();
        ctx.fillStyle = hot;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r * 0.2, 0, TAU);
        ctx.fill();
      }
      if (p.pulse > 0) {
        const k = 1 - p.pulse;
        ctx.globalAlpha = p.pulse * 0.55;
        ctx.strokeStyle = hot;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + k * ts * 0.9, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _glyphs() {
    const g = this.game;
    const ctx = this.ctx;
    const ts = this.tile;
    for (const gl of g.glyphs) {
      const c = this.tileCenter(gl.x, gl.y);
      const r = ts * 0.2;
      const bob = Math.sin(this.t * 1.7 + gl.x) * 2.5;
      ctx.save();
      ctx.translate(c.x, c.y + bob);
      ctx.rotate(this.t * 0.25 + gl.y);
      ctx.strokeStyle = gl.active ? 'rgba(160,250,245,0.95)' : 'rgba(143,230,226,0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(r * 0.45, 0);
      ctx.lineTo(0, r * 0.45);
      ctx.lineTo(-r * 0.45, 0);
      ctx.closePath();
      ctx.stroke();
      if (gl.active) {
        ctx.globalAlpha = 0.35 + Math.sin(this.t * 3) * 0.12;
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.6);
        glow.addColorStop(0, 'rgba(143,230,226,0.5)');
        glow.addColorStop(1, 'rgba(143,230,226,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 2.6, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _fragments() {
    const g = this.game;
    const ctx = this.ctx;
    const ts = this.tile;
    for (const f of g.fragments) {
      if (f.collected) continue;
      const c = this.tileCenter(f.x, f.y);
      const bob = Math.sin(this.t * 1.3 + f.t) * 3;
      ctx.save();
      ctx.translate(c.x, c.y + bob);
      ctx.rotate(Math.sin(this.t * 0.8 + f.t) * 0.25 + 0.4);
      ctx.fillStyle = 'rgba(255, 247, 228, 0.92)';
      ctx.strokeStyle = 'rgba(185,138,75,0.9)';
      ctx.lineWidth = 1;
      const s = ts * 0.12;
      ctx.beginPath();
      ctx.moveTo(-s, 0); ctx.lineTo(0, -s * 1.3); ctx.lineTo(s, 0); ctx.lineTo(0, s * 1.3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  _exit() {
    const g = this.game;
    const ctx = this.ctx;
    const ts = this.tile;
    const c = this.tileCenter(g.exit.x, g.exit.y);
    const unlocked = g.doors.every((d) => d.open);
    ctx.save();
    // stone threshold
    ctx.fillStyle = 'rgba(50,42,30,0.22)';
    ctx.fillRect(c.x - ts * 0.42, c.y - ts * 0.4, ts * 0.84, ts * 0.84);
    ctx.fillStyle = unlocked ? 'rgba(252,240,214,0.72)' : 'rgba(214,204,184,0.6)';
    ctx.fillRect(c.x - ts * 0.4, c.y - ts * 0.36, ts * 0.8, ts * 0.76);
    // reveal
    const inner = ctx.createLinearGradient(c.x, c.y - ts * 0.3, c.x, c.y + ts * 0.36);
    if (unlocked) {
      inner.addColorStop(0, 'rgba(255, 226, 168, 0.95)');
      inner.addColorStop(1, 'rgba(214, 168, 108, 0.55)');
    } else {
      inner.addColorStop(0, 'rgba(96, 94, 90, 0.55)');
      inner.addColorStop(1, 'rgba(52, 54, 56, 0.7)');
    }
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.moveTo(c.x - ts * 0.26, c.y + ts * 0.34);
    ctx.lineTo(c.x - ts * 0.26, c.y - ts * 0.02);
    ctx.quadraticCurveTo(c.x, c.y - ts * 0.38, c.x + ts * 0.26, c.y - ts * 0.02);
    ctx.lineTo(c.x + ts * 0.26, c.y + ts * 0.34);
    ctx.closePath();
    ctx.fill();
    // ink arch frame
    ctx.strokeStyle = '#252b31';
    ctx.lineWidth = Math.max(2.5, ts * 0.05);
    ctx.beginPath();
    ctx.moveTo(c.x - ts * 0.3, c.y + ts * 0.36);
    ctx.lineTo(c.x - ts * 0.3, c.y - ts * 0.03);
    ctx.quadraticCurveTo(c.x, c.y - ts * 0.43, c.x + ts * 0.3, c.y - ts * 0.03);
    ctx.lineTo(c.x + ts * 0.3, c.y + ts * 0.36);
    ctx.stroke();
    // brass keystone
    ctx.strokeStyle = 'rgba(185,138,75,0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - ts * 0.42);
    ctx.lineTo(c.x, c.y - ts * 0.3);
    ctx.stroke();
    if (unlocked) {
      const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, ts * 0.8);
      glow.addColorStop(0, 'rgba(255, 236, 190, 0.5)');
      glow.addColorStop(1, 'rgba(255, 236, 190, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(c.x, c.y, ts * 0.8, 0, TAU); ctx.fill();
      const pulse = 0.5 + Math.sin(this.t * 2.2) * 0.2;
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = 'rgba(255,248,225,0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(c.x, c.y + ts * 0.05, ts * 0.13, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  _route() {
    const g = this.game;
    if (!g.route.length) return;
    const ctx = this.ctx;
    const ts = this.tile;
    ctx.save();
    ctx.translate(4, 6);
    ctx.strokeStyle = 'rgba(47,109,120,0.20)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(this.ox + (g.anchor.x + 0.5) * ts, this.oy + (g.anchor.y + 0.5) * ts);
    let x = g.anchor.x, y = g.anchor.y;
    for (const name of g.route) {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[name];
      x += d[0]; y += d[1];
      ctx.lineTo(this.ox + (x + 0.5) * ts, this.oy + (y + 0.5) * ts);
    }
    ctx.stroke();
    ctx.restore();
  }

  _player() {
    const g = this.game;
    const ts = this.tile;
    const c = this.tileCenter(this.visual.x, this.visual.y);
    const moving = this.visual.x !== g.player.x || this.visual.y !== g.player.y;
    const bob = Math.sin(this.t * 9) * (moving ? 1.6 : 0.5);
    const ctx = this.ctx;
    ctx.save();
    // shadow
    ctx.fillStyle = 'rgba(35, 28, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(c.x + 2, c.y + ts * 0.26, ts * 0.19, ts * 0.07, 0, 0, TAU);
    ctx.fill();
    // lantern halo
    const halo = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, ts * 0.75);
    halo.addColorStop(0, 'rgba(255, 228, 170, 0.20)');
    halo.addColorStop(1, 'rgba(255, 228, 170, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(c.x, c.y, ts * 0.75, 0, TAU); ctx.fill();
    ctx.translate(c.x, c.y + bob);
    const f = this.visual.facing;
    const lean = f === 'left' ? -1 : f === 'right' ? 1 : 0;
    const H = ts * 0.34;
    // long ink coat
    const coat = ctx.createLinearGradient(0, -H, 0, H);
    coat.addColorStop(0, '#323a42');
    coat.addColorStop(1, '#1c2229');
    ctx.fillStyle = coat;
    ctx.strokeStyle = '#14181d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-ts * 0.14 + lean * 2, H);
    ctx.quadraticCurveTo(-ts * 0.17, -ts * 0.02, -ts * 0.09 + lean * 2, -H * 0.62);
    ctx.quadraticCurveTo(0 + lean * 3, -H * 0.82, ts * 0.09 + lean * 2, -H * 0.62);
    ctx.quadraticCurveTo(ts * 0.17, -ts * 0.02, ts * 0.14 + lean * 2, H);
    ctx.quadraticCurveTo(0 + lean * 2, H * 0.86, -ts * 0.14 + lean * 2, H);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // ivory collar / scarf
    ctx.fillStyle = '#efe4ce';
    ctx.beginPath();
    ctx.moveTo(-ts * 0.075 + lean * 2, -H * 0.6);
    ctx.lineTo(0 + lean * 3, -H * 0.85);
    ctx.lineTo(ts * 0.075 + lean * 2, -H * 0.6);
    ctx.lineTo(0 + lean * 3, -H * 0.52);
    ctx.closePath();
    ctx.fill();
    // head
    ctx.fillStyle = '#20262c';
    ctx.beginPath();
    ctx.arc(lean * 2.5, -H * 0.92, ts * 0.072, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(239,228,206,0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(lean * 2.5, -H * 0.92, ts * 0.072, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    // brass lantern at trailing hand
    const lx = lean * 4 - ts * 0.13;
    const ly = -H * 0.08;
    ctx.strokeStyle = 'rgba(185,138,75,0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-ts * 0.07 + lean * 2, -H * 0.42);
    ctx.lineTo(lx, ly - ts * 0.04);
    ctx.stroke();
    const lamp = ctx.createRadialGradient(lx, ly, 0, lx, ly, ts * 0.14);
    lamp.addColorStop(0, 'rgba(255,236,190,0.95)');
    lamp.addColorStop(0.35, 'rgba(224,180,119,0.55)');
    lamp.addColorStop(1, 'rgba(224,180,119,0)');
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(lx, ly, ts * 0.14, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  _echoFigure() {
    const g = this.game;
    const preview = !g.echo.active && g.route.length > 0;
    if (!g.echo.active && !preview) return;
    const ts = this.tile;
    const c = preview
      ? this.tileCenter(this.visual.x, this.visual.y)
      : this.tileCenter(this.visual.ex, this.visual.ey);
    const ctx = this.ctx;
    ctx.save();
    // trail
    if (!preview && g.echo.trail.length > 1) {
      ctx.strokeStyle = 'rgba(143,230,226,0.34)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      g.echo.trail.forEach((p, i) => {
        const tc = this.tileCenter(p.x, p.y);
        if (i === 0) ctx.moveTo(tc.x, tc.y);
        else ctx.lineTo(tc.x, tc.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < g.echo.trail.length; i += 2) {
        const p = g.echo.trail[i];
        const tc = this.tileCenter(p.x, p.y);
        ctx.fillStyle = 'rgba(143,230,226,0.4)';
        ctx.beginPath();
        ctx.arc(tc.x, tc.y, 1.2, 0, TAU);
        ctx.fill();
      }
    }
    const alpha = preview ? 0.26 : g.echo.replaying ? 0.9 : 0.62 + Math.sin(this.t * 2.4) * 0.08;
    ctx.globalAlpha = alpha;
    // echo glow floor ring
    const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, ts * 0.55);
    glow.addColorStop(0, 'rgba(143,230,226,0.28)');
    glow.addColorStop(1, 'rgba(143,230,226,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(c.x, c.y, ts * 0.55, 0, TAU); ctx.fill();
    // wireframe figure — dark echo-glass core so it reads over a lit plate
    const bob = Math.sin(this.t * 2.1) * 1.5;
    ctx.translate(c.x, c.y + bob);
    ctx.shadowColor = 'rgba(9, 34, 46, 0.65)';
    ctx.shadowBlur = 7;
    ctx.strokeStyle = 'rgba(208,255,251,0.95)';
    ctx.fillStyle = 'rgba(22, 62, 84, 0.62)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-ts * 0.12, ts * 0.24);
    ctx.quadraticCurveTo(-ts * 0.15, -ts * 0.02, -ts * 0.07, -ts * 0.18);
    ctx.quadraticCurveTo(0, -ts * 0.27, ts * 0.07, -ts * 0.18);
    ctx.quadraticCurveTo(ts * 0.15, -ts * 0.02, ts * 0.12, ts * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -ts * 0.255, ts * 0.062, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // floating memory diamond
    const dy = -ts * 0.44 + Math.sin(this.t * 1.8) * 2;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, dy - ts * 0.05);
    ctx.lineTo(ts * 0.04, dy);
    ctx.lineTo(0, dy + ts * 0.05);
    ctx.lineTo(-ts * 0.04, dy);
    ctx.closePath();
    ctx.stroke();
    // dashed orbit
    ctx.globalAlpha = 0.3;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.ellipse(0, ts * 0.28, ts * 0.24, ts * 0.075, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  _particles() {
    const g = this.game;
    const ctx = this.ctx;
    // echo resting pulse
    if (g.echo.resting) {
      const c = this.tileCenter(g.echo.x, g.echo.y);
      const k = (this.t * 0.6) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.35;
      ctx.strokeStyle = '#9ff0ea';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(c.x, c.y, this.tile * (0.18 + k * 0.7), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    // glyph motes
    for (const gl of g.glyphs) {
      if (!gl.active) continue;
      const c = this.tileCenter(gl.x, gl.y);
      for (let i = 0; i < 3; i++) {
        const a = this.t * 0.8 + i * 2.1;
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#bffbf7';
        ctx.beginPath();
        ctx.arc(c.x + Math.cos(a) * this.tile * 0.33, c.y + Math.sin(a * 1.3) * this.tile * 0.33, 1.3, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  _guideMarkers() {
    const guide = this.guide;
    if (!guide) return;
    const g = this.game;
    const ts = this.tile;
    const ctx = this.ctx;

    if (g.route.length === 0 && !g.echo.active) {
      const ac = this.tileCenter(g.anchor.x, g.anchor.y);
      this._tag(ac.x, ac.y + ts * 0.44, 'START', 'brass', false);
    }

    const target = guide.target;
    if (target) {
      const c = this.tileCenter(target.x, target.y);
      const color = target.kind === 'brass' || target.kind === 'exit' ? '#a97a3d' : '#2f6d78';
      const r = ts * 0.42;

      ctx.save();
      // target brackets
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      const L = ts * 0.14;
      const corners = [
        [-r, -r, 1, 1], [r, -r, -1, 1], [-r, r, 1, -1], [r, r, -1, -1],
      ];
      for (const [dx, dy, sx, sy] of corners) {
        const x = c.x + dx;
        const y = c.y + dy;
        ctx.beginPath();
        ctx.moveTo(x, y + sy * L);
        ctx.lineTo(x, y);
        ctx.lineTo(x + sx * L, y);
        ctx.stroke();
      }
      // breathing ring
      const k = (this.t * 0.75) % 1;
      ctx.globalAlpha = (1 - k) * (guide.shiftPrompt ? 0.65 : 0.4);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(c.x, c.y, ts * (0.3 + k * 0.55), 0, TAU);
      ctx.stroke();
      // centre dot
      ctx.globalAlpha = guide.shiftPrompt ? 0.8 : 0.5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2, 0, TAU);
      ctx.fill();
      ctx.restore();

      const above = c.y > this.oy + ts * 1.1;
      const tone = target.kind === 'brass' || target.kind === 'exit' ? 'brass' : 'cyan';
      this._tag(c.x, above ? c.y - ts * 0.52 : c.y + ts * 0.44, target.label, tone, above, guide.shiftPrompt);
    }

    if (g.echo.active && !g.echo.replaying) {
      const sameTarget = target && target.x === g.echo.x && target.y === g.echo.y;
      const samePlayer = g.echo.x === g.player.x && g.echo.y === g.player.y;
      if (!sameTarget && !samePlayer) {
        const ec = this.tileCenter(g.echo.x, g.echo.y);
        this._tag(ec.x, ec.y - ts * 0.5, 'ECHO', 'cyan', true);
      }
    }
  }

  _tag(x, y, text, tone = 'ink', above = true, pulse = false) {
    const ctx = this.ctx;
    ctx.save();
    const size = Math.max(8, Math.min(11, this.tile * 0.17));
    ctx.font = `600 ${size}px "SFMono-Regular", "Cascadia Mono", Menlo, Consolas, monospace`;
    const padX = 8;
    const h = Math.max(19, this.tile * 0.36);
    const w = ctx.measureText(text).width + padX * 2;
    const tx = clamp(x - w / 2, 8, this.w - w - 8);
    const ty = above ? Math.max(6, y - h) : y;

    if (pulse) {
      const a = 0.45 + Math.sin(this.t * 6) * 0.25;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(47,109,120,0.2)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(tx - 4, ty - 4, w + 8, h + 8, 6);
      else ctx.rect(tx - 4, ty - 4, w + 8, h + 8);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = tone === 'cyan' ? 'rgba(22,58,66,0.94)' : 'rgba(26,31,38,0.94)';
    ctx.strokeStyle = tone === 'cyan' ? 'rgba(143,230,226,0.6)' : 'rgba(224,180,119,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(tx, ty, w, h, 3);
    else ctx.rect(tx, ty, w, h);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f5edde';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, tx + w / 2, ty + h / 2 + 0.5);

    // connector to the tile
    ctx.strokeStyle = 'rgba(29,35,42,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (above) {
      ctx.moveTo(x, ty + h);
      ctx.lineTo(x, y + this.tile * 0.28);
    } else {
      ctx.moveTo(x, ty);
      ctx.lineTo(x, y - this.tile * 0.26);
    }
    ctx.stroke();
    ctx.restore();
  }

  _effects() {
    const ctx = this.ctx;
    for (const e of this.effects) {
      const k = e.t / e.life;
      if (e.type === 'shift') {
        const c = this.tileCenter(e.x, e.y);
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.5;
        ctx.strokeStyle = '#a9f6f0';
        ctx.lineWidth = 2 * (1 - k) + 0.5;
        ctx.beginPath();
        ctx.arc(c.x, c.y, this.tile * (0.3 + k * 3.2), 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = (1 - k) * 0.18;
        ctx.fillStyle = '#8fe6e2';
        ctx.beginPath();
        ctx.arc(c.x, c.y, this.tile * (0.2 + k * 2.4), 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (e.type === 'plate') {
        const c = this.tileCenter(e.x, e.y);
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.6;
        ctx.strokeStyle = e.color || '#e0b477';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, this.tile * (0.2 + k * 0.8), 0, TAU);
        ctx.stroke();
        ctx.restore();
      } else if (e.type === 'door') {
        const c = this.tileCenter(e.x, e.y);
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.5;
        ctx.fillStyle = 'rgba(210, 195, 165, 0.8)';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + k;
          const r = this.tile * (0.15 + k * 0.7 + (i % 3) * 0.08);
          ctx.beginPath();
          ctx.arc(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.6, 1.6 * (1 - k), 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      } else if (e.type === 'win') {
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.45;
        const g = ctx.createRadialGradient(this.w / 2, this.h / 2, 0, this.w / 2, this.h / 2, this.w * 0.7);
        g.addColorStop(0, 'rgba(255, 244, 214, 0.9)');
        g.addColorStop(0.5, 'rgba(143, 230, 226, 0.25)');
        g.addColorStop(1, 'rgba(143, 230, 226, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.w, this.h);
        ctx.restore();
      } else if (e.type === 'fracture') {
        const c = this.tileCenter(e.x, e.y);
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.7;
        ctx.strokeStyle = '#b06a5a';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 4; i++) {
          const a = i * 1.6 + 0.3;
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(c.x + Math.cos(a) * this.tile * 0.3 * (1 + k), c.y + Math.sin(a) * this.tile * 0.3 * (1 + k));
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  _roomFrame() {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(29,35,42,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.ox - 8.5, this.oy - 8.5, this.roomW + 17, this.roomH + 17);
    ctx.strokeStyle = 'rgba(143,230,226,0.35)';
    ctx.strokeRect(this.ox - 2.5, this.oy - 2.5, this.roomW + 5, this.roomH + 5);
    // corner ticks
    ctx.strokeStyle = 'rgba(29,35,42,0.65)';
    ctx.lineWidth = 1.5;
    const L = 16;
    const corners = [[this.ox - 12, this.oy - 12, 1, 1], [this.ox + this.roomW + 12, this.oy - 12, -1, 1], [this.ox - 12, this.oy + this.roomH + 12, 1, -1], [this.ox + this.roomW + 12, this.oy + this.roomH + 12, -1, -1]];
    for (const [x, y, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _dustLayer() {
    const ctx = this.ctx;
    ctx.save();
    for (const d of this.dust) {
      ctx.globalAlpha = d.a;
      ctx.fillStyle = '#fff7e6';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  _vignette() {
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.28, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.78);
    g.addColorStop(0, 'rgba(40,30,18,0)');
    g.addColorStop(1, 'rgba(40,30,18,0.26)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);
  }
}
